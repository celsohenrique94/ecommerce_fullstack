import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMinus, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";

import { Botao } from "@/components/Botao";
import { formatarValor } from "@/lib/utils/formatar";

interface Item {
    id: number;
    nome: string;
    preco_centavos: number;
    quantidadeSelecionada: number;
    estoque: number;
}

interface ItemCarrinhoProps {
    item: Item;
    botaoAumentar: () => void;
    botaoDiminuir: () => void;
    botaoRemover: () => void;
}

export const ItemCarrinho = ({ item, botaoAumentar, botaoDiminuir, botaoRemover }: ItemCarrinhoProps) => {
    return (
        <div className="itemCarrinho" key={item.id}>
            <div className="itemCarrinhoInformacoes">
                <div className="itemCarrinhoDescricao">{item.nome}</div>
                <div className="itemCarrinhoPrecoUnitario">{formatarValor(item.preco_centavos / 100)}/un</div>
            </div>
            <div className="itemCarrinhoQuantidade">
                <Botao 
                    className={"itemCarrinhoBotaoQuantidade"}
                    label={`Diminuir quantidade de ${item.nome}`}
                    onClick={botaoDiminuir}
                    conteudo={<FontAwesomeIcon icon={faMinus}/>}/>
                <span className="itemCarrinhoQuantidadeValor">{item.quantidadeSelecionada}</span>
                <Botao
                    className={"itemCarrinhoBotaoQuantidade"}
                    label={`Aumentar quantidade de ${item.nome}`}
                    onClick={botaoAumentar}
                    conteudo={<FontAwesomeIcon icon={faPlus}/>}/>
            </div>
            <div className="itemCarrinhoPrecoTotal">{formatarValor((item.preco_centavos * item.quantidadeSelecionada) / 100)}</div>
            <Botao
                className={"itemCarrinhoBotaoRemover"}
                label={`Remover ${item.nome} do carrinho`}
                onClick={botaoRemover}
                conteudo={<FontAwesomeIcon icon={faTrash}/>}/>
        </div>        
    );

}