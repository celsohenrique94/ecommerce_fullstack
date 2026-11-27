import Image from "next/image";

import { formatarValor } from "@/app/utils/formatar";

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
    return (
        <main className="paginaProdutoEspecifico">
            <div className="produtoEspecificoGrid">
                <div className="produtoEspecificoImagemPrincipal">
                    <Image
                        src={produto.url_imagem}
                        alt={produto.nome}
                        width={0}
                        height={0}
                        sizes="100vw"
                        />
                </div>
                <section className="produtoEspecificoInformacoes">
                    <h1 className="produtoEspecificoNome">{produto.nome}</h1>
    
                    <div className="produtoEspecificoInformacoesPreco">
                        <span className="produtoEspecificoPrecoAtual">{formatarValor(produto.preco_centavos / 100)}</span>
                        <span className="produtoEspecificoTextoParcelas">ou 10x de {formatarValor((produto.preco_centavos / 10) / 100)} sem juros</span>
                    </div>
    
                    <label>Quantidade</label>
                    <BotaoQuantidade id={produto.id} estoque={produto.estoque}/>
                </section>
            </div>
    
            <div className="produtoEspecificoPainelInformacoes produtoEspecificoDescricao">
                <h2 className="produtoEspecificoTituloDescricao">Descrição do produto</h2>
                <p>{produto.descricao}</p>
                <ul className="produtoEspecificoEspecificacoes">
                    {Object.entries(informacoesProduto).map(([chave, valor]) => (
                        <li key={chave}><strong>{chave}</strong>: {valor}</li>
                    ))}
                </ul>
            </div>
        </main>
    );
}