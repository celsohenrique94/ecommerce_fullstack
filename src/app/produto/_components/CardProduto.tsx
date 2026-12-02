import Image from "next/image";
import Link from "next/link";

import { formatarValor } from "@/lib/utils/formatar";
import { BotaoCheckout } from "@/components/BotaoCheckout"; // ajuste o caminho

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
        <div className="cardProduto">
            <Link className="linkCardProduto" href={`/produto/${produto.slug}`}>
                <div className="imagemProduto">
                    <Image
                        src={produto.url_imagem}
                        alt={produto.nome}
                        width={230}
                        height={140}
                        loading="eager"
                    />
                    <h2 className="descricaoProduto">{produto.nome}</h2>
                </div>
            </Link>

            <div className="informacoesCardProduto">
                <div className="dadosProduto">
                    <p className="precoProduto">{formatarValor(produto.preco_centavos / 100)}</p>
                    <p className="estoqueProduto">
                        {produtoIndisponivel
                            ? 'Produto indisponível'
                            : `Unidades disponíveis: ${produto.estoque}`}
                    </p>
                </div>
                <div className="adicionarProdutoCarrinho">
                    <BotaoCheckout
                        className="botaoComprarCard"
                        itens={produtoIndisponivel ? [] : [{ id: produto.id, quantidade: 1 }]}
                        textoPadrao="Comprar agora"
                    />
                </div>
            </div>
        </div>
    );
}