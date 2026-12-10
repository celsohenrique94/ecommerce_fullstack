import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonResumoAdministracao() {
    return (
        <div
            aria-busy="true"
            aria-label="Carregando resumo da loja"
            className="grid grid-cols-1 md:grid-cols-3 gap-3 px-[15px] mb-5"
        >
            {Array.from({ length: 3 }).map((_, indice) => (
                <div
                    key={indice}
                    className="p-4 bg-white [border:var(--bordaPadrao)] rounded-lg shadow-cartao flex flex-col gap-2"
                >
                    <div className={`${CLASSES_SKELETON} w-3/4 h-4 rounded`} />
                    <div className={`${CLASSES_SKELETON} w-1/2 h-7 rounded`} />
                    <div className={`${CLASSES_SKELETON} w-full h-3.5 rounded`} />
                </div>
            ))}
        </div>
    );
}
