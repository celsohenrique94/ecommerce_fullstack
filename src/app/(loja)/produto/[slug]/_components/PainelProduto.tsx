import Image from "next/image";

import { BotaoFavorito } from "@/components/BotaoFavorito";
import { PaginaConteudo } from "@/components/PaginaConteudo";
import { PainelCartao } from "@/components/PainelCartao";
import { TituloSecao } from "@/components/TituloSecao";
import { formatarValor } from "@/lib/utils/formatar";
import { calcularPrecoComDesconto, temDesconto } from "@/lib/utils/preco";

import { AvaliacoesProduto } from "./AvaliacoesProduto";
import { BotaoQuantidade } from "./BotaoQuantidade";

interface Produto {
    id: number;
    nome: string;
    url_imagem: string;
    preco_centavos: number;
    desconto_percentual: number;
    estoque: number;
    descricao: string;
}

interface AvaliacaoDoProduto {
    id: number;
    nota: number;
    comentario: string | null;
    criadoEm: Date;
    nomeAutor: string;
}

interface PainelProdutoProps {
    produto: Produto;
    informacoesProduto: Record<string, string>;
    avaliacoes: AvaliacaoDoProduto[];
    mediaDasNotas: number | null;
    totalDeAvaliacoes: number;
    usuarioPodeAvaliar: boolean;
    mensagemCarregamentoAvaliacoes?: string | null;
}

export const PainelProduto = ({
    produto,
    informacoesProduto,
    avaliacoes,
    mediaDasNotas,
    totalDeAvaliacoes,
    usuarioPodeAvaliar,
    mensagemCarregamentoAvaliacoes = null,
}: PainelProdutoProps) => {
    const produtoIndisponivel = produto.estoque <= 0;
    const produtoEmPromocao = temDesconto(produto.desconto_percentual);
    const precoFinalCentavos = calcularPrecoComDesconto(
        produto.preco_centavos,
        produto.desconto_percentual
    );

    return (
        <PaginaConteudo>
            <PainelCartao>
                <div className="grid grid-cols-1 gap-[30px] mb-6 md:grid-cols-2">
                    <div className="relative self-start mt-1.5 w-full max-w-[520px] mx-auto md:max-w-none border border-borda rounded-[10px] bg-white overflow-hidden">
                        <Image
                            src={produto.url_imagem}
                            alt={produto.nome}
                            width={0}
                            height={0}
                            sizes="(min-width: 768px) 50vw, 100vw"
                            className="block w-full h-auto"
                            />
                    </div>
                    <section className="flex flex-col gap-5">
                        <div className="flex items-start justify-between gap-3">
                            <h1 className="text-texto-item font-bold text-[1.6rem]">{produto.nome}</h1>
                            <BotaoFavorito
                                produtoId={produto.id}
                                nomeProduto={produto.nome}
                                variante="detalhe"
                            />
                        </div>
        
                        <div className="flex flex-col gap-1">
                            {produtoEmPromocao && (
                                <span className="text-[1rem] text-texto-suave line-through">
                                    {formatarValor(produto.preco_centavos / 100)}
                                </span>
                            )}
                            <div className="flex items-center gap-2.5">
                                <span className="text-texto-item font-bold text-[2rem]">
                                    {formatarValor(precoFinalCentavos / 100)}
                                </span>
                                {produtoEmPromocao && (
                                    <span className="inline-block px-2.5 py-1 text-[0.85rem] leading-none font-bold text-white bg-[#16a34a] rounded-full">
                                        -{produto.desconto_percentual}%
                                    </span>
                                )}
                            </div>
                        </div>
        
                        {produtoIndisponivel ? (
                            <p className="inline-block self-start px-2 py-0.5 text-[0.8rem] text-item-menu bg-superficie-quente rounded-full">Produto indisponível</p>
                        ) : (
                            <>
                                <label>Quantidade</label>
                                <BotaoQuantidade id={produto.id} estoque={produto.estoque}/>
                            </>
                        )}
                    </section>
                </div>
        
                <section className="[border-top:var(--bordaPadrao)] pt-6">
                    <TituloSecao>Descrição do produto</TituloSecao>
                    <p className="mb-4 text-texto-item leading-[1.6]">{produto.descricao}</p>
                    <ul className="flex flex-col gap-2 text-texto-item text-[0.9rem] list-none">
                        {Object.entries(informacoesProduto).map(([chave, valor]) => (
                            <li key={chave}><strong>{chave}</strong>: {valor}</li>
                        ))}
                    </ul>
                </section>

                <AvaliacoesProduto
                    produtoId={produto.id}
                    avaliacoes={avaliacoes}
                    mediaDasNotas={mediaDasNotas}
                    totalDeAvaliacoes={totalDeAvaliacoes}
                    usuarioPodeAvaliar={usuarioPodeAvaliar}
                    mensagemCarregamento={mensagemCarregamentoAvaliacoes}
                />
            </PainelCartao>
        </PaginaConteudo>
    );
}