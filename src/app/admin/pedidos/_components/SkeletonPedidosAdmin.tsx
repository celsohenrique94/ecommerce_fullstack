import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonPedidosAdmin() {
    return (
        <div
            aria-busy="true"
            aria-label="Carregando pedidos"
            className="flex flex-col gap-4 p-[15px]"
        >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Array.from({ length: 4 }).map((_, indice) => (
                    <div
                        key={indice}
                        className="p-3 bg-white [border:var(--bordaPadrao)] rounded-lg flex flex-col gap-2"
                    >
                        <div className={`${CLASSES_SKELETON} w-2/3 h-3.5 rounded`} />
                        <div className={`${CLASSES_SKELETON} w-1/2 h-6 rounded`} />
                    </div>
                ))}
            </div>
            <div className={`${CLASSES_SKELETON} w-full h-14 rounded-lg`} />
            {Array.from({ length: 3 }).map((_, indice) => (
                <div
                    key={indice}
                    className="p-4 bg-white [border:var(--bordaPadrao)] rounded-lg flex flex-col gap-2.5"
                >
                    <div className={`${CLASSES_SKELETON} w-1/3 h-5 rounded`} />
                    <div className={`${CLASSES_SKELETON} w-full h-4 rounded`} />
                    <div className={`${CLASSES_SKELETON} w-2/3 h-4 rounded`} />
                </div>
            ))}
        </div>
    );
}
