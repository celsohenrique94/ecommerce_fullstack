export function SkeletonProduto() {
    return (
        <main className="paginaProdutoEspecifico" aria-busy="true" aria-label="Carregando produto">
            <div className="produtoEspecificoGrid">
                <div className="produtoEspecificoImagemPrincipal">
                    <div className="skeleton skeletonImagemProduto" />
                </div>

                <section className="produtoEspecificoInformacoes">
                    <div className="skeleton skeletonTitulo" />

                    <div className="produtoEspecificoInformacoesPreco">
                        <div className="skeleton skeletonPreco" />
                        <div className="skeleton skeletonLinha skeletonLinhaCurta" />
                    </div>

                    <label>Quantidade</label>
                    <div className="skeleton skeletonBotaoAdicionar" />
                </section>
            </div>

            <div className="produtoEspecificoPainelInformacoes produtoEspecificoDescricao">
                <h2 className="produtoEspecificoTituloDescricao">Descrição do produto</h2>
                <div className="skeleton skeletonLinha" />
                <div className="skeleton skeletonLinha" />
                <div className="skeleton skeletonLinha skeletonLinhaCurta" />
                <ul className="produtoEspecificoEspecificacoes">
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