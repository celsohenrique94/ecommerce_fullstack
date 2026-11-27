export function SkeletonCarrinho() {
    return (
        <div className="checkoutGrid">
            <section>
                <div className="carrinhoPainel">
                    <div className="skeletonPainelCarrinhoTitulo" />
                    <div className="carrinhoLista">
                        {[1, 2, 3].map((indice) => (
                            <div className="itemCarrinho" key={indice}>
                                <div className="skeletonItemCarrinhoInformacoes">
                                    <div className="skeletonNomeItem" />
                                    <div className="skeletonItemCarrinhoPrecoUnitario" />
                                </div>
                                <div className="skeletonQuantidade" />
                                <div className="skeletonItemCarrinhoPrecoTotal" />
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <aside className="carrinhoResumoPainel">
                <div className="carrinhoPainel">
                    <div className="skeletonPainelCarrinhoTitulo" />
                    <div className="skeletonResumo" />
                    <div className="skeletonBotaoCheckout" />
                </div>
            </aside>
        </div>
    );
}