export function SkeletonBannersCategoria({ quantidade = 8 }: { quantidade?: number }) {
    return (
        <section className="blocoBannersCategoria" aria-busy="true" aria-label="Carregando categorias">
            {Array.from({ length: quantidade }).map((_, indice) => (
                <div className="bannerCategoria" key={indice}>
                    <div className="skeleton skeletonBannerCategoria" />
                </div>
            ))}
        </section>
    );
}