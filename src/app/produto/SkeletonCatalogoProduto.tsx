export function SkeletonCatalogoProduto({ quantidade = 10 }: { quantidade?: number }) {
    return (
        <div className="blocoConteudo" aria-busy="true" aria-label="Carregando produtos">
            <aside className="menuLateral">
                <h2 className="tituloMenu">Nossa loja</h2>
                <h3 className="secaoMenu">Categorias</h3>
                <ul className="listaItensMenu">
                    {Array.from({ length: 8 }).map((_, indice) => (
                        <li key={indice}>
                            <div className="skeleton skeletonMenuItem" />
                        </li>
                    ))}
                </ul>
            </aside>

        <section className="vitrineProdutos">
            {Array.from({ length: quantidade }).map((_, indice) => (
                <div className="cardProduto" key={indice}>
                    <div className="imagemProduto">
                        <div className="skeleton skeletonImagem" />
                        <div className="skeleton skeletonLinha" />
                    </div>
                    <div className="informacoesCardProduto">
                        <div className="dadosProduto">
                            <div className="skeleton skeletonLinha skeletonLinhaCurta" />
                            <div className="skeleton skeletonLinha" />
                        </div>
                        <div className="skeleton skeletonBotao" />
                    </div>
                </div>
            ))}
        </section>
    </div>
  );
}