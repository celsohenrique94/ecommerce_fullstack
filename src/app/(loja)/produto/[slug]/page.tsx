import { Suspense } from 'react'

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { AvisoDeErro } from '@/components/AvisoDeErro'
import { PaginaConteudo } from '@/components/PaginaConteudo'
import { buscarPedidoElegivelParaAvaliacao } from '@/lib/acoes/avaliacao'
import { buscarAvaliacoesDoProduto } from '@/lib/dados/avaliacao'
import { buscarProdutoPorSlug, buscarProdutosRelacionados } from '@/lib/dados/produto'
import { gerarUrlImagemOpenGraph } from '@/lib/imagens/url-de-imagem-cloudinary'
import { formatarValor } from '@/lib/utils/formatar'
import { calcularPrecoComDesconto, temDesconto } from '@/lib/utils/preco'

import { PainelProduto } from './_components/PainelProduto'
import { ProdutosRelacionados } from './_components/ProdutosRelacionados'
import { SkeletonProduto } from './_components/SkeletonProduto'

const LIMITE_DESCRICAO_METADATA = 160;

function montarDescricaoMetadata(
    precoCentavos: number,
    descontoPercentual: number,
    descricaoProduto: string
): string {
    const precoFinalCentavos = calcularPrecoComDesconto(precoCentavos, descontoPercentual);
    const precoFormatado = formatarValor(precoFinalCentavos / 100).replace(/\u00A0/g, ' ');
    const prefixoPreco = temDesconto(descontoPercentual)
        ? `Por ${precoFormatado} (-${descontoPercentual}% OFF)`
        : `Por ${precoFormatado}`;

    const descricaoLimpa = descricaoProduto.replace(/\s+/g, ' ').trim();
    if (!descricaoLimpa) {
        return `${prefixoPreco} na PetShop Store.`;
    }

    const textoCompleto = `${prefixoPreco} — ${descricaoLimpa}`;
    if (textoCompleto.length <= LIMITE_DESCRICAO_METADATA) {
        return textoCompleto;
    }

    return `${textoCompleto.slice(0, LIMITE_DESCRICAO_METADATA - 3).trimEnd()}...`;
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}): Promise<Metadata> {
    const { slug } = await params;

    const produto = await buscarProdutoPorSlug(slug).catch((erro) => {
        console.error("Erro ao gerar metadata do produto:", erro);
        return null;
    });

    if (!produto) {
        return {
            title: "Produto não encontrado",
            description: "Confira todos os produtos disponíveis na PetShop Store.",
        };
    }

    const descricaoMetadata = montarDescricaoMetadata(
        produto.preco_centavos,
        produto.desconto_percentual,
        produto.descricao
    );
    const urlImagemOpenGraph = gerarUrlImagemOpenGraph(produto.url_imagem);
    const imagemOtimizadaOpenGraph = urlImagemOpenGraph !== produto.url_imagem;

    return {
        title: produto.nome,
        description: descricaoMetadata,
        openGraph: {
            type: "website",
            locale: "pt_BR",
            siteName: "PetShop Store",
            title: `${produto.nome} | PetShop Store`,
            description: descricaoMetadata,
            images: [
                {
                    url: urlImagemOpenGraph,
                    alt: produto.nome,
                    ...(imagemOtimizadaOpenGraph
                        ? { width: 1200, height: 630, type: "image/jpeg" }
                        : {}),
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title: `${produto.nome} | PetShop Store`,
            description: descricaoMetadata,
            images: [urlImagemOpenGraph],
        },
    };
}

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
            return (
                <PaginaConteudo>
                    <AvisoDeErro mensagem="Não foi possível carregar o produto agora. Tente novamente." />
                </PaginaConteudo>
            );
        }

        if (!produto) {
            notFound();
        }

        const informacoesProduto = produto.detalhes as Record<string, string>;
        const [resultadoAvaliacoes, idPedidoElegivel, produtosRelacionados] = await Promise.all([
            buscarAvaliacoesDoProduto(produto.id),
            buscarPedidoElegivelParaAvaliacao(produto.id),
            buscarProdutosRelacionados(produto.categoria_id, produto.id).catch((erro) => {
                console.error("Erro ao carregar produtos relacionados:", erro);
                return [];
            }),
        ]);

        const avaliacoes = resultadoAvaliacoes.sucesso ? resultadoAvaliacoes.avaliacoes : [];
        const mediaDasNotas = resultadoAvaliacoes.sucesso ? resultadoAvaliacoes.mediaDasNotas : null;
        const totalDeAvaliacoes = resultadoAvaliacoes.sucesso ? resultadoAvaliacoes.totalDeAvaliacoes : 0;
        const mensagemCarregamentoAvaliacoes = resultadoAvaliacoes.sucesso
            ? null
            : resultadoAvaliacoes.mensagem;

    return (
        <>
            <PainelProduto 
                produto={produto} 
                informacoesProduto={informacoesProduto}
                avaliacoes={avaliacoes}
                mediaDasNotas={mediaDasNotas}
                totalDeAvaliacoes={totalDeAvaliacoes}
                usuarioPodeAvaliar={idPedidoElegivel !== null}
                mensagemCarregamentoAvaliacoes={mensagemCarregamentoAvaliacoes}
            />
            <ProdutosRelacionados produtos={produtosRelacionados} />
        </>
    )
};

export default function DetalhesProduto({params}: {params: Promise<{slug: string}>}) {
    return (
        <Suspense fallback={<SkeletonProduto/>}>
            <ConteudoProduto params={params}/>
        </Suspense>
    );
}
