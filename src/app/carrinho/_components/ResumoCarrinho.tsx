import { formatarValor } from "@/app/utils/formatar";
import { BotaoCheckout } from "@/components/BotaoCheckout";

interface ResumoCarrinhoProps {
    totalItens: number;
    totalValor: number;
}

export const ResumoCarrinho = ({totalItens, totalValor}: ResumoCarrinhoProps) => {

    const valorFormatado = formatarValor(totalValor / 100);

    return (
        <aside className="carrinhoResumoPainel">
            <div className="carrinhoPainel">
                <h2 className="carrinhoPainelTitulo">Resumo</h2>

                <div className="carrinhoResumoInformacoes">
                    <div className="carrinhoResumoSubTotal">
                        <span>Subtotal ({totalItens})</span>
                        <span>{valorFormatado}</span>
                    </div>
                    <div className="carrinhoResumoValorTotalTitulo">
                        <span>Total</span>
                        <span className="carrinhoResumoValorTotalPreco">{valorFormatado}</span>
                    </div>
                </div>
                <BotaoCheckout className="carrinhoResumoBotaoCheckout" />
            </div>
        </aside>
    );
}
