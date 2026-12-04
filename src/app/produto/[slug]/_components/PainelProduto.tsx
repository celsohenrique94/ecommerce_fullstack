import Image from "next/image";

import { PaginaConteudo } from "@/components/PaginaConteudo";
import { PainelCartao } from "@/components/PainelCartao";
import { TituloSecao } from "@/components/TituloSecao";
import { formatarValor } from "@/lib/utils/formatar";

import { BotaoQuantidade } from "./BotaoQuantidade";

interface Produto {
    id: number;
    nome: string;
    url_imagem: string;
    preco_centavos: number;
    estoque: number;
    descricao: string;
}

interface PainelProdutoProps {
    produto: Produto;
    informacoesProduto: Record<string, string>;
}

export const PainelProduto = ({ produto, informacoesProduto }: PainelProdutoProps) => {
    const produtoIndisponivel = produto.estoque <= 0;

    return (
        <PaginaConteudo>
            <div className="grid grid-cols-1 gap-[30px] mb-6 min-[900px]:grid-cols-2">
                <div className="relative mt-1.5 border border-[#b2b5b9] rounded-[10px] bg-[#f1f5f9] overflow-hidden">
                    <Image
                        src={produto.url_imagem}
                        alt={produto.nome}
                        width={0}
                        height={0}
                        sizes="100vw"
                        className="block w-auto h-auto max-w-full"
                        />
                </div>
                <section className="flex flex-col gap-5">
                    <h1 className="text-[#0f172a] font-bold text-[1.6rem]">{produto.nome}</h1>
    
                    <div className="flex flex-col gap-1">
                        <span className="text-[#0284c7] font-bold text-[2rem]">{formatarValor(produto.preco_centavos / 100)}</span>
                    </div>
    
                    {produtoIndisponivel ? (
                        <p className="text-[#b45309] text-[0.8rem]">Produto indisponível</p>
                    ) : (
                        <>
                            <label>Quantidade</label>
                            <BotaoQuantidade id={produto.id} estoque={produto.estoque}/>
                        </>
                    )}
                </section>
            </div>
    
            <PainelCartao>
                <TituloSecao>Descrição do produto</TituloSecao>
                <p className="mb-4 text-[#1e293b] leading-[1.6]">{produto.descricao}</p>
                <ul className="flex flex-col gap-2 text-[#1e293b] text-[0.9rem] list-none">
                    {Object.entries(informacoesProduto).map(([chave, valor]) => (
                        <li key={chave}><strong>{chave}</strong>: {valor}</li>
                    ))}
                </ul>
            </PainelCartao>
        </PaginaConteudo>
    );
}