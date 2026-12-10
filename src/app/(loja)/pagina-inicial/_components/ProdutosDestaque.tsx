import { CardProduto } from "@/app/(loja)/produto/_components/CardProduto";
import { AvisoDeErro } from "@/components/AvisoDeErro";
import { buscarProdutosEmDestaque } from "@/lib/dados/produto";

export async function ProdutosDestaque() {
    const produtosEmDestaque = await buscarProdutosEmDestaque().catch((erro) => {
        console.error("Erro ao carregar produtos em destaque:", erro);
        return null;
    });

    if (produtosEmDestaque === null) {
        return (
            <div className="px-2.5 md:px-5 mx-auto mt-6 w-full max-w-[1360px]">
                <AvisoDeErro mensagem="Não foi possível carregar os produtos em destaque agora." />
            </div>
        );
    }

    if (produtosEmDestaque.length === 0) {
        return null;
    }

    return (
        <>
            <h2 className="m-5 md:m-[30px] text-center">Produtos em destaque</h2>
            <section className="grid grid-cols-1 min-[360px]:grid-cols-2 min-[900px]:grid-cols-4 auto-rows-auto min-[900px]:auto-rows-[380px] gap-2.5 md:gap-5 px-2.5 md:px-5 mx-auto w-full max-w-[1360px]">
                {produtosEmDestaque.map((produto) => (
                    <CardProduto key={produto.id} produto={produto} />
                ))}
            </section>
        </>
    );
}
