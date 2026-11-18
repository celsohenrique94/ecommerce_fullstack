export function SkeletonCarrinho() {
    return (
        <div className="checkoutGrid">
            <section>
                <div className="painelCartaoCarrinho">
                    <div className="skeleton skeletonTituloCarrinho" />
                    <div className="listaCarrinho">
                        {[1, 2, 3].map((numero) => (
                            <div className="itemCarrinho" key={numero}>
                                <div className="skeletonInformacaoItem">
                                    <div className="skeleton skeletonNomeItem" />
                                    <div className="skeleton skeletonPrecoUnitario" />
                                </div>
                                <div className="skeleton skeletonQuantidade" />
                                <div className="skeleton skeletonPrecoItem" />
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <aside className="barraLateralCheckout">
                <div className="painelCartaoCarrinho">
                    <div className="skeleton skeletonTituloCarrinho" />
                    <div className="skeleton skeletonResumo" />
                    <div className="skeleton skeletonBotaoCheckout" />
                </div>
            </aside>
        </div>
    );
}