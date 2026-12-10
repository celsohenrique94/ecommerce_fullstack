import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMinus, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";

import { Botao } from "@/components/Botao";
import { formatarValor } from "@/lib/utils/formatar";
import { calcularPrecoComDesconto } from "@/lib/utils/preco";

interface Item {
    id: number;
    nome: string;
    preco_centavos: number;
    desconto_percentual: number;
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
    const precoUnitarioCentavos = calcularPrecoComDesconto(
        item.preco_centavos,
        item.desconto_percentual
    );

    return (
        <div className="flex flex-wrap items-center gap-3 py-4 [border-bottom:var(--bordaPadrao)] last:border-b-0" key={item.id}>
            <div className="flex-1 [@media(max-width:600px)]:basis-[calc(100%_-_100px)]">
                <div className="text-[0.85rem] font-semibold text-texto-item">{item.nome}</div>
                <div className="mt-0.5 text-[0.75rem] text-texto-suave">{formatarValor(precoUnitarioCentavos / 100)}/un</div>
            </div>
            <div className="flex items-center [border:var(--bordaPadrao)] rounded-lg">
                <Botao 
                    className={"px-3 py-2 text-texto-item bg-transparent border-none cursor-pointer [transition:background-color_0.2s] hover:bg-fundo-pagina"}
                    label={`Diminuir quantidade de ${item.nome}`}
                    onClick={botaoDiminuir}
                    conteudo={<FontAwesomeIcon icon={faMinus}/>}/>
                <span className="min-w-7 text-center text-[0.9rem] font-semibold">{item.quantidadeSelecionada}</span>
                <Botao
                    className={"px-3 py-2 text-texto-item bg-transparent border-none cursor-pointer [transition:background-color_0.2s] hover:bg-fundo-pagina"}
                    label={`Aumentar quantidade de ${item.nome}`}
                    onClick={botaoAumentar}
                    conteudo={<FontAwesomeIcon icon={faPlus}/>}/>
            </div>
            <div className="min-w-[90px] text-right">{formatarValor((precoUnitarioCentavos * item.quantidadeSelecionada) / 100)}</div>
            <Botao
                className={"p-2 text-texto-suave bg-transparent border-none cursor-pointer [transition:color_0.2s] hover:text-[#b91c1c]"}
                label={`Remover ${item.nome} do carrinho`}
                onClick={botaoRemover}
                conteudo={<FontAwesomeIcon icon={faTrash}/>}/>
        </div>        
    );

}