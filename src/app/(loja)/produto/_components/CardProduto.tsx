import Image from "next/image";
import Link from "next/link";

import { BotaoAdicionarCarrinho } from "@/components/BotaoAdicionarCarrinho";
import { BotaoFavorito } from "@/components/BotaoFavorito";
import { formatarValor } from "@/lib/utils/formatar";
import { calcularPrecoComDesconto, temDesconto } from "@/lib/utils/preco";

interface Produto {
    id: number;
    nome: string;
    url_imagem: string;
    preco_centavos: number;
    desconto_percentual: number;
    estoque: number;
    slug: string;
}

interface CardProdutoProps {
    produto: Produto;
    aoAlterarFavorito?: (favoritado: boolean) => void;
}

export const CardProduto = ({ produto, aoAlterarFavorito }: CardProdutoProps) => {
    const produtoIndisponivel = produto.estoque <= 0;
    const produtoEmPromocao = temDesconto(produto.desconto_percentual);
    const precoFinalCentavos = calcularPrecoComDesconto(
        produto.preco_centavos,
        produto.desconto_percentual
    );

    return (
        <div className="relative flex flex-col justify-between p-2.5 max-[600px]:p-2 bg-card-produto rounded-xl shadow-[0_2px_12px_rgba(59,35,20,0.06)] [transition:transform_0.2s,box-shadow_0.2s] hover:-translate-y-[5px] hover:shadow-[0_12px_26px_rgba(59,35,20,0.12)]">
            {/* Link estendido (after:inset-0) torna o card clicável sem aninhar botões em <a>; z-10/z-20 mantêm os botões clicáveis acima. */}
            <div className="absolute top-3.5 right-3.5 max-[600px]:top-3 max-[600px]:right-3 z-20">
                <BotaoFavorito
                    produtoId={produto.id}
                    nomeProduto={produto.nome}
                    variante="card"
                    aoAlterar={aoAlterarFavorito}
                />
            </div>
            <Link
                className="text-inherit no-underline after:absolute after:inset-0 after:content-['']"
                href={`/produto/${produto.slug}`}
            >
                <div className="flex flex-col overflow-hidden">
                    <Image
                        src={produto.url_imagem}
                        alt={produto.nome}
                        width={230}
                        height={140}
                        loading="eager"
                        className="w-full h-auto aspect-[3/2] object-cover bg-white rounded"
                    />
                    <h2 className="mt-[5px] text-[14px] max-[600px]:text-[12px] max-[600px]:leading-snug font-normal text-item-menu">{produto.nome}</h2>
                </div>
            </Link>

            <div className="flex flex-col gap-2">
                <div className="flex flex-col gap-0.5">
                    {produtoEmPromocao && (
                        <p className="text-[12px] max-[600px]:text-[11px] leading-tight text-left text-texto-suave line-through">
                            {formatarValor(produto.preco_centavos / 100)}
                        </p>
                    )}
                    <div className="flex justify-between items-center gap-1.5 max-[600px]:flex-col max-[600px]:items-start max-[600px]:gap-1">
                        <div className="flex items-center gap-1.5">
                            <p className="text-[16px] max-[600px]:text-[14px] font-bold text-left text-texto-item">
                                {formatarValor(precoFinalCentavos / 100)}
                            </p>
                            {produtoEmPromocao && (
                                <span className="inline-block px-1.5 py-0.5 text-[11px] max-[600px]:text-[10px] leading-none font-bold text-white bg-[#16a34a] rounded-full">
                                    -{produto.desconto_percentual}%
                                </span>
                            )}
                        </div>
                        <p className={`inline-block px-2 py-0.5 text-[0.7em] max-[600px]:text-[10px] text-right max-[600px]:text-left text-item-menu rounded-full ${produtoIndisponivel ? 'bg-superficie-quente' : 'bg-mel'}`}>
                            {produtoIndisponivel
                                ? 'Produto indisponível'
                                : `Estoque: ${produto.estoque}`}
                        </p>
                    </div>
                </div>
                <div className="relative z-10">
                    <BotaoAdicionarCarrinho
                        className="p-[3px] w-full font-[inherit] text-white bg-botao-destaque border border-botao-destaque rounded-[5px] cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover disabled:opacity-60 disabled:cursor-not-allowed max-[600px]:min-h-11 max-[600px]:px-1 max-[600px]:text-[12px] max-[600px]:leading-tight"
                        id={produto.id}
                        disponivel={!produtoIndisponivel}
                    />
                </div>
            </div>
        </div>
    );
}