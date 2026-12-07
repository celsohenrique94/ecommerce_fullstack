import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonMeusPedidos({ quantidade = 3 }: { quantidade?: number }) {
    return (
        <div aria-busy="true" aria-label="Carregando pedidos">
            <div className="flex justify-between items-center mb-5 pb-3 [border-bottom:var(--bordaPadrao)]">
                <div className={`${CLASSES_SKELETON} h-6 w-36 rounded-lg`} />
                <div className={`${CLASSES_SKELETON} h-4 w-20 rounded-lg`} />
            </div>

            <div className="flex flex-col gap-4">
                {Array.from({ length: quantidade }).map((_, indice) => (
                    <article
                        key={indice}
                        className="p-4 [border:var(--bordaPadrao)] rounded-[10px]"
                    >
                        <header className="flex justify-between items-center gap-3 mb-3 pb-3 [border-bottom:var(--bordaPadrao)]">
                            <div className="flex flex-col gap-1.5">
                                <div className={`${CLASSES_SKELETON} h-5 w-28 rounded-lg`} />
                                <div className={`${CLASSES_SKELETON} h-3.5 w-36 rounded-lg`} />
                            </div>
                            <div className={`${CLASSES_SKELETON} h-6 w-24 rounded-full`} />
                        </header>

                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <div className="flex flex-col gap-1.5 flex-1">
                                <div className={`${CLASSES_SKELETON} h-4 w-2/5 rounded-lg`} />
                                <div className={`${CLASSES_SKELETON} h-3.5 w-16 rounded-lg`} />
                            </div>
                            <div className={`${CLASSES_SKELETON} h-4 w-20 rounded-lg`} />
                        </div>

                        <footer className="flex justify-between items-center gap-3 mt-3 pt-3 [border-top:var(--bordaPadrao)]">
                            <div className="flex flex-col gap-1.5">
                                <div className={`${CLASSES_SKELETON} h-3.5 w-40 rounded-lg`} />
                                <div className={`${CLASSES_SKELETON} h-5 w-28 rounded-lg`} />
                            </div>
                        </footer>
                    </article>
                ))}
            </div>
        </div>
    );
}
