import { Suspense } from 'react'

import Image from 'next/image'

import { formatarValor } from '@/app/utils/formatar'
import { buscarProdutoPorSlug } from '@/lib/dados/produto'

import { BotaoQuantidade } from './BotaoQuantidade'
import { SkeletonProduto } from './SkeletonProduto'

import './produto-id.css'

async function ConteudoProduto({
        params,
    }: {
        params: Promise<{ slug: string }>;
    }) {
        const { slug } = await params;
        const produto = await buscarProdutoPorSlug(slug)

        const informacoesProduto = produto?.detalhes as Record<string, string>;

    if (!produto) {
        return <p>Produto não encontrado.</p>
    }

    return (
    <main className="paginaProdutoEspecifico">
        <div className="produtoGrid">
            <div className="produtoImagemPrincipal">
                <Image
                    src={produto.url_imagem}
                    alt={produto.nome}
                    width={0}
                    height={0}
                    sizes="100vw"
                    />
            </div>
            <section className="produtoInfo">
                <h1 className="produtoNome">{produto.nome}</h1>

                <div className="produtoPreco">
                    <span className="precoAtual">{formatarValor(produto.preco_centavos / 100)}</span>
                    <span className="textoPedidoProdutoEspecifico">ou 10x de {formatarValor((produto.preco_centavos / 10) / 100)} sem juros</span>
                </div>

                <label>Quantidade</label>
                <BotaoQuantidade id={produto.id} estoque={produto.estoque}/>
            </section>
        </div>

        <div className="painelCartaoProdutoEspecifico produtoDescricao">
            <h2 className="secaoTituloProdutoEspecifico">Descrição do produto</h2>
            <p>{produto.descricao}</p>
            <ul className="produtoEspecificacoes">
                {Object.entries(informacoesProduto).map(([chave, valor]) => (
                    <li key={chave}><strong>{chave}</strong>: {valor}</li>
                ))}
            </ul>
        </div>
    </main>
  )
};

export default function DetalhesProduto({params}: {params: Promise<{slug: string}>}) {
    return (
        <Suspense fallback={<SkeletonProduto/>}>
            <ConteudoProduto params={params}/>
        </Suspense>
    );
}
