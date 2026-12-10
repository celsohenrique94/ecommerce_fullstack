import { CardProduto } from "@/app/(loja)/produto/_components/CardProduto";

interface ProdutoRelacionado {
    id: number;
    nome: string;
    url_imagem: string;
    preco_centavos: number;
    desconto_percentual: number;
    estoque: number;
    slug: string;
}

interface ProdutosRelacionadosProps {
    produtos: ProdutoRelacionado[];
}

export function ProdutosRelacionados({ produtos }: ProdutosRelacionadosProps) {
    if (produtos.length === 0) {
        return null;
    }

    return (
        <section
            aria-label="Produtos relacionados"
            className="mx-auto mb-10 px-2.5 w-full max-w-[1200px]"
        >
            <h2 className="mb-5 text-[1.35rem] font-bold text-texto-item">
                Você também pode gostar
            </h2>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 min-[900px]:grid-cols-4 auto-rows-auto min-[900px]:auto-rows-[360px] gap-2.5 md:gap-5">
                {produtos.map((produto) => (
                    <CardProduto key={produto.id} produto={produto} />
                ))}
            </div>
        </section>
    );
}
