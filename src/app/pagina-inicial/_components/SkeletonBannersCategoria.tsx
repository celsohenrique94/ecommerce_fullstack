import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonBannersCategoria({ quantidade = 8 }: { quantidade?: number }) {
    return (
        <section className="grid grid-cols-2 md:grid-cols-4 w-full h-auto" aria-busy="true" aria-label="Carregando categorias">
            {Array.from({ length: quantidade }).map((_, indice) => (
                <div className="px-2.5 pt-2.5 pb-0 hover:-translate-y-[6px]" key={indice}>
                    <div className={`${CLASSES_SKELETON} aspect-[7/9] w-full rounded-lg`} />
                </div>
            ))}
        </section>
    );
}
