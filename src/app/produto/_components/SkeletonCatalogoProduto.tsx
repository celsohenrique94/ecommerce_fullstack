import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonCatalogoProduto({ quantidade = 10 }: { quantidade?: number }) {
    return (
        <div className="flex gap-5 px-5 pb-5" aria-busy="true" aria-label="Carregando produtos">
            <aside className="shrink-0 p-2.5 w-[250px] bg-cabecalho shadow-menu">
                <h2 className="mb-5 pb-[5px] text-center text-item-menu [border-bottom:var(--bordaMenu)]">Nossa loja</h2>
                <h3 className="mb-[15px] px-2.5 py-1.5 text-[1.1em] font-bold text-item-menu">Categorias</h3>
                <ul className="list-none">
                    {Array.from({ length: 8 }).map((_, indice) => (
                        <li key={indice}>
                            <div className={`${CLASSES_SKELETON} w-full h-9 rounded-lg`} />
                        </li>
                    ))}
                </ul>
            </aside>

        <section className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] auto-rows-[340px] grow gap-5 p-5 min-w-0">
            {Array.from({ length: quantidade }).map((_, indice) => (
                <div className="flex flex-col justify-between p-2.5 bg-card-produto rounded-lg shadow-menu hover:-translate-y-[6px] hover:shadow-[0_8px_20px_rgba(255,122,26,0.28)]" key={indice}>
                    <div className="flex flex-col overflow-hidden">
                        <div className={`${CLASSES_SKELETON} w-[230px] max-w-full h-[140px] rounded-lg`} />
                        <div className={`${CLASSES_SKELETON} w-full h-4 rounded-lg`} />
                    </div>
                    <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                            <div className={`${CLASSES_SKELETON} w-[60%] h-4 rounded-lg`} />
                            <div className={`${CLASSES_SKELETON} w-full h-4 rounded-lg`} />
                        </div>
                        <div className={`${CLASSES_SKELETON} w-full h-10 rounded-lg`} />
                    </div>
                </div>
            ))}
        </section>
    </div>
  );
}
