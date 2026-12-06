import { BotaoCheckout } from "@/components/BotaoCheckout";
import { PainelCartao } from "@/components/PainelCartao";
import { TituloSecao } from "@/components/TituloSecao";
import { formatarValor } from "@/lib/utils/formatar";

interface ResumoCarrinhoProps {
    totalItens: number;
    totalValor: number;
}

export const ResumoCarrinho = ({totalItens, totalValor}: ResumoCarrinhoProps) => {

    const valorFormatado = formatarValor(totalValor / 100);

    return (
        <aside className="carrinhoResumoPainel">
            <PainelCartao>
                <TituloSecao className="justify-between">Resumo</TituloSecao>

                <div className="flex flex-col gap-2.5 text-[0.85rem]">
                    <div className="flex justify-between text-texto-suave">
                        <span>Subtotal ({totalItens})</span>
                        <span>{valorFormatado}</span>
                    </div>
                    <div className="flex justify-between mt-1 pt-3 text-[1.1rem] font-bold text-texto-suave [border-top:var(--bordaPadrao)]">
                        <span>Total</span>
                        <span className="text-texto-item">{valorFormatado}</span>
                    </div>
                </div>
                <BotaoCheckout className="flex justify-center items-center gap-2 mt-5 p-[15px] w-full text-[1rem] font-bold font-[inherit] text-white bg-checkout border-none rounded-[10px] shadow-[0_4px_12px_rgba(194,65,12,0.25)] no-underline cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover" />
            </PainelCartao>
        </aside>
    );
}
