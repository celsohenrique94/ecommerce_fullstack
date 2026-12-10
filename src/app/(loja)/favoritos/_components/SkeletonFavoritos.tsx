import { CLASSES_SKELETON } from "@/components/classes-skeleton";
import { PaginaConteudo } from "@/components/PaginaConteudo";

export function SkeletonFavoritos() {
    return (
        <PaginaConteudo>
            <div aria-busy="true" aria-label="Carregando favoritos">
                <div className={`${CLASSES_SKELETON} h-8 w-48 mb-6 rounded-lg`} />
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 md:gap-5">
                    {Array.from({ length: 4 }).map((_, indice) => (
                        <div
                            key={indice}
                            className={`${CLASSES_SKELETON} h-[320px] rounded-lg`}
                        />
                    ))}
                </div>
            </div>
        </PaginaConteudo>
    );
}
