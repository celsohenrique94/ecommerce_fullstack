import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonProdutosDestaque({ quantidade = 8 }: { quantidade?: number }) {
    return (
        <div aria-busy="true" aria-label="Carregando produtos em destaque">
            <div className={`${CLASSES_SKELETON} mx-auto my-5 md:my-[30px] h-7 w-56 rounded-lg`} />
            <section className="grid grid-cols-1 min-[360px]:grid-cols-2 min-[900px]:grid-cols-4 auto-rows-auto min-[900px]:auto-rows-[380px] gap-2.5 md:gap-5 px-2.5 md:px-5 mx-auto w-full max-w-[1360px]">
                {Array.from({ length: quantidade }).map((_, indice) => (
                    <div
                        className="flex flex-col justify-between gap-3 p-2.5 max-[600px]:p-2 bg-card-produto [border:var(--bordaPadrao)] rounded-lg shadow-menu"
                        key={indice}
                    >
                        <div className="flex flex-col gap-2 overflow-hidden">
                            <div className={`${CLASSES_SKELETON} w-full aspect-[3/2] h-auto rounded-lg`} />
                            <div className={`${CLASSES_SKELETON} w-3/4 h-4 rounded-lg`} />
                        </div>
                        <div className="flex flex-col gap-2">
                            <div className="flex justify-between items-center gap-2">
                                <div className={`${CLASSES_SKELETON} w-1/3 h-4 rounded-lg`} />
                                <div className={`${CLASSES_SKELETON} w-1/3 h-4 rounded-lg`} />
                            </div>
                            <div className={`${CLASSES_SKELETON} w-full h-9 rounded-lg`} />
                        </div>
                    </div>
                ))}
            </section>
        </div>
    );
}
