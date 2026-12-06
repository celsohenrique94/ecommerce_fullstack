import Image from "next/image";
import Link from "next/link";

import { BotaoCheckout } from "@/components/BotaoCheckout";
import { formatarValor } from "@/lib/utils/formatar";

interface Produto {
    id: number;
    nome: string;
    url_imagem: string;
    preco_centavos: number;
    estoque: number;
    slug: string;
}

interface CardProdutoProps {
    produto: Produto;
}

export const CardProduto = ({ produto }: CardProdutoProps) => {
    const produtoIndisponivel = produto.estoque <= 0;

    return (
        <div className="relative flex flex-col justify-between p-2.5 max-[600px]:p-2 bg-card-produto [border:var(--bordaPadrao)] rounded-lg shadow-menu hover:-translate-y-[6px] hover:shadow-[0_8px_20px_rgba(59,35,20,0.12)]">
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
                <div className="flex justify-between items-center max-[600px]:flex-col max-[600px]:items-start max-[600px]:gap-1">
                    <p className="text-[16px] max-[600px]:text-[14px] font-bold text-left text-texto-item">{formatarValor(produto.preco_centavos / 100)}</p>
                    <p className={`inline-block px-2 py-0.5 text-[0.7em] max-[600px]:text-[10px] text-right max-[600px]:text-left text-item-menu rounded-full ${produtoIndisponivel ? 'bg-superficie-quente' : 'bg-mel'}`}>
                        {produtoIndisponivel
                            ? 'Produto indisponível'
                            : `Unidades disponíveis: ${produto.estoque}`}
                    </p>
                </div>
                <div className="relative z-10">
                    <BotaoCheckout
                        className="p-[3px] w-full font-[inherit] text-white bg-botao-destaque border border-botao-destaque rounded-[5px] cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover disabled:opacity-60 disabled:cursor-not-allowed max-[600px]:min-h-11 max-[600px]:px-1 max-[600px]:text-[12px] max-[600px]:leading-tight"
                        itens={produtoIndisponivel ? [] : [{ id: produto.id, quantidade: 1 }]}
                        textoPadrao="Comprar agora"
                    />
                </div>
            </div>
        </div>
    );
}