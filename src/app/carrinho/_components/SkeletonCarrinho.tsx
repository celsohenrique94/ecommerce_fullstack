import { PainelCartao } from "@/components/PainelCartao";

export function SkeletonCarrinho() {
    return (
        <div className="checkoutGrid">
            <section>
                <PainelCartao>
                    <div className="mb-5 w-2/5 h-6" />
                    <div className="flex flex-col">
                        {[1, 2, 3].map((indice) => (
                            <div className="flex flex-wrap items-center gap-3 py-4 [border-bottom:var(--bordaPadrao)] last:border-b-0" key={indice}>
                                <div className="flex flex-1 flex-col gap-1.5">
                                    <div className="w-3/5 h-[14px]" />
                                    <div className="w-[30%] h-3" />
                                </div>
                                <div className="rounded-lg w-[100px] h-9" />
                                <div className="w-[90px] h-[18px]" />
                            </div>
                        ))}
                    </div>
                </PainelCartao>
            </section>

            <aside className="carrinhoResumoPainel">
                <PainelCartao>
                    <div className="mb-5 w-2/5 h-6" />
                    <div className="mb-5 h-20" />
                    <div className="rounded-[10px] h-[50px]" />
                </PainelCartao>
            </aside>
        </div>
    );
}
