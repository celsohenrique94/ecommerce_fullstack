import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonBannersCategoria({ quantidade = 8 }: { quantidade?: number }) {
    return (
        <section
            className="mx-auto w-full max-w-[1360px] px-2.5 md:px-4"
            aria-busy="true"
            aria-label="Carregando categorias"
        >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
                {Array.from({ length: quantidade }).map((_, indice) => (
                    <div
                        key={indice}
                        className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_12px_rgba(59,35,20,0.06)]"
                    >
                        <div className={`${CLASSES_SKELETON} aspect-square w-full`} />
                        <div className="flex items-center justify-center min-h-[56px] md:min-h-[62px] px-3 py-2.5">
                            <div className={`${CLASSES_SKELETON} h-4 w-24 rounded-full`} />
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
