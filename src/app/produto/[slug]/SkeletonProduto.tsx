export function SkeletonProduto() {
    return (
        <main className="paginaProdutoEspecifico" aria-busy="true" aria-label="Carregando produto">
            <div className="produtoGrid">
                <div className="produtoImagemPrincipal">
                    <div className="skeleton skeletonImagemProduto" />
                </div>

                <section className="produtoInfo">
                    <div className="skeleton skeletonTitulo" />

                    <div className="produtoPreco">
                        <div className="skeleton skeletonPreco" />
                        <div className="skeleton skeletonLinha skeletonLinhaCurta" />
                    </div>

                    <label>Quantidade</label>
                    <div className="skeleton skeletonBotaoAdicionar" />
                </section>
            </div>

            <div className="painelCartaoProdutoEspecifico produtoDescricao">
                <h2 className="secaoTituloProdutoEspecifico">Descrição do produto</h2>
                <div className="skeleton skeletonLinha" />
                <div className="skeleton skeletonLinha" />
                <div className="skeleton skeletonLinha skeletonLinhaCurta" />
                <ul className="produtoEspecificacoes">
                    {Array.from({ length: 4 }).map((_, indice) => (
                        <li key={indice}>
                            <div className="skeleton skeletonLinha" />
                        </li>
                    ))}
                </ul>
            </div>
        </main>
    );
}