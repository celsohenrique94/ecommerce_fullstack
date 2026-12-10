import { CLASSES_SKELETON } from "@/components/classes-skeleton";

export function SkeletonCatalogoProduto({ quantidade = 10 }: { quantidade?: number }) {
    return (
        <div className="flex flex-col min-[900px]:flex-row gap-5 px-5 max-[900px]:px-3 pb-5" aria-busy="true" aria-label="Carregando produtos">
            <aside className="shrink-0 p-2.5 w-full min-[900px]:w-[250px] bg-cabecalho [border:var(--bordaPadrao)] rounded-lg shadow-menu">
                <h2 className="mb-5 max-[900px]:mb-3 pb-[5px] text-center text-item-menu [border-bottom:var(--bordaMenu)]">Nossa loja</h2>
                <h3 className="mb-[15px] max-[900px]:mb-2 px-2.5 py-1.5 text-[1.1em] font-bold text-item-menu">Categorias</h3>
                <div className={`${CLASSES_SKELETON} min-[900px]:hidden mb-4 h-11 w-full max-w-sm rounded-lg`} />

                <ul className="mb-5 list-none max-[900px]:hidden">
                    {Array.from({ length: 8 }).map((_, indice) => (
                        <li key={indice}>
                            <div className={`${CLASSES_SKELETON} w-full h-9 rounded-lg`} />
                        </li>
                    ))}
                </ul>
            </aside>

        <div className="flex flex-col grow min-w-0 gap-3">
            <div className="flex flex-col sm:flex-row gap-2.5 p-3 bg-cabecalho [border:var(--bordaPadrao)] rounded-lg shadow-menu">
                <div className={`${CLASSES_SKELETON} flex-1 h-10 rounded-lg`} />
                <div className={`${CLASSES_SKELETON} w-40 h-10 rounded-lg`} />
            </div>
            <section className="grid grid-cols-1 min-[360px]:grid-cols-2 min-[600px]:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] auto-rows-auto min-[900px]:auto-rows-[340px] grow gap-2.5 p-2.5 min-[600px]:gap-5 min-[600px]:p-5 min-w-0">
                {Array.from({ length: quantidade }).map((_, indice) => (
                    <div className="flex flex-col justify-between p-2.5 max-[600px]:p-2 bg-card-produto [border:var(--bordaPadrao)] rounded-lg shadow-menu hover:-translate-y-[6px] hover:shadow-[0_8px_20px_rgba(59,35,20,0.12)]" key={indice}>
                        <div className="flex flex-col overflow-hidden">
                            <div className={`${CLASSES_SKELETON} w-full aspect-[3/2] h-auto rounded-lg`} />
                            <div className={`${CLASSES_SKELETON} w-full h-4 max-[600px]:h-3 rounded-lg`} />
                        </div>
                        <div className="flex flex-col gap-2">
                            <div className="flex justify-between items-center max-[600px]:flex-col max-[600px]:items-start max-[600px]:gap-1">
                                <div className={`${CLASSES_SKELETON} w-[60%] h-4 rounded-lg`} />
                                <div className={`${CLASSES_SKELETON} w-full h-4 rounded-lg`} />
                            </div>
                            <div className={`${CLASSES_SKELETON} w-full h-10 max-[600px]:h-11 rounded-lg`} />
                        </div>
                    </div>
                ))}
            </section>
        </div>
    </div>
  );
}
