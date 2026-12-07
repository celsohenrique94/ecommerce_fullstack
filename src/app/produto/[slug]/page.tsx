import { Suspense } from 'react'

import { buscarPedidoElegivelParaAvaliacao } from '@/lib/acoes/avaliacao'
import { buscarAvaliacoesDoProduto } from '@/lib/dados/avaliacao'
import { buscarProdutoPorSlug } from '@/lib/dados/produto'

import { PainelProduto } from './_components/PainelProduto'
import { SkeletonProduto } from './_components/SkeletonProduto'

async function ConteudoProduto({
        params,
    }: {
        params: Promise<{ slug: string }>;
    }) {
        const { slug } = await params;

        let produto;
        try {
            produto = await buscarProdutoPorSlug(slug)
        } catch (erro) {
            console.error("Erro ao carregar produto:", erro);
            return <p>Não foi possível carregar o produto agora. Tente novamente.</p>
        }

        if (!produto) {
            return <p>Produto não encontrado.</p>
        }

        const informacoesProduto = produto.detalhes as Record<string, string>;
        const resultadoAvaliacoes = await buscarAvaliacoesDoProduto(produto.id);
        const idPedidoElegivel = await buscarPedidoElegivelParaAvaliacao(produto.id);

        const avaliacoes = resultadoAvaliacoes.sucesso ? resultadoAvaliacoes.avaliacoes : [];
        const mediaDasNotas = resultadoAvaliacoes.sucesso ? resultadoAvaliacoes.mediaDasNotas : null;
        const totalDeAvaliacoes = resultadoAvaliacoes.sucesso ? resultadoAvaliacoes.totalDeAvaliacoes : 0;
        const mensagemCarregamentoAvaliacoes = resultadoAvaliacoes.sucesso
            ? null
            : resultadoAvaliacoes.mensagem;

    return (
        <PainelProduto 
            produto={produto} 
            informacoesProduto={informacoesProduto}
            avaliacoes={avaliacoes}
            mediaDasNotas={mediaDasNotas}
            totalDeAvaliacoes={totalDeAvaliacoes}
            usuarioPodeAvaliar={idPedidoElegivel !== null}
            mensagemCarregamentoAvaliacoes={mensagemCarregamentoAvaliacoes}
        />
    )
};

export default function DetalhesProduto({params}: {params: Promise<{slug: string}>}) {
    return (
        <Suspense fallback={<SkeletonProduto/>}>
            <ConteudoProduto params={params}/>
        </Suspense>
    );
}
