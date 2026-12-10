import { CLASSES_SKELETON } from "@/components/classes-skeleton";
import { PainelCartao } from "@/components/PainelCartao";

export function SkeletonCarrinho() {
    return (
        <div
            aria-busy="true"
            aria-label="Carregando carrinho"
            className="grid grid-cols-1 gap-[30px] min-[1000px]:grid-cols-[1fr_400px]"
        >
            <section>
                <PainelCartao>
                    <div className={`${CLASSES_SKELETON} mb-5 w-2/5 h-6 rounded-lg`} />
                    <div className="flex flex-col">
                        {[1, 2, 3].map((indice) => (
                            <div
                                className="flex flex-wrap items-center gap-3 py-4 [border-bottom:var(--bordaPadrao)] last:border-b-0"
                                key={indice}
                            >
                                <div className="flex flex-1 flex-col gap-1.5">
                                    <div className={`${CLASSES_SKELETON} w-3/5 h-[14px] rounded-md`} />
                                    <div className={`${CLASSES_SKELETON} w-[30%] h-3 rounded-md`} />
                                </div>
                                <div className={`${CLASSES_SKELETON} rounded-lg w-[100px] h-9`} />
                                <div className={`${CLASSES_SKELETON} w-[90px] h-[18px] rounded-md`} />
                            </div>
                        ))}
                    </div>
                </PainelCartao>
            </section>

            <aside>
                <PainelCartao>
                    <div className={`${CLASSES_SKELETON} mb-5 w-2/5 h-6 rounded-lg`} />
                    <div className={`${CLASSES_SKELETON} mb-5 h-20 rounded-lg`} />
                    <div className={`${CLASSES_SKELETON} rounded-[10px] h-[50px]`} />
                </PainelCartao>
            </aside>
        </div>
    );
}
