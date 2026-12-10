import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    buscarProdutoPorSlug: vi.fn(),
    buscarProdutosRelacionados: vi.fn(),
    buscarAvaliacoesDoProduto: vi.fn(),
    buscarPedidoElegivelParaAvaliacao: vi.fn(),
    notFound: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    notFound: mocks.notFound,
    useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/lib/dados/produto", () => ({
    buscarProdutoPorSlug: mocks.buscarProdutoPorSlug,
    buscarProdutosRelacionados: mocks.buscarProdutosRelacionados,
}));

vi.mock("@/lib/dados/avaliacao", () => ({
    buscarAvaliacoesDoProduto: mocks.buscarAvaliacoesDoProduto,
}));

vi.mock("@/lib/acoes/avaliacao", () => ({
    buscarPedidoElegivelParaAvaliacao: mocks.buscarPedidoElegivelParaAvaliacao,
}));

vi.mock("@/components/BotaoFavorito", () => ({
    BotaoFavorito: () => null,
}));

vi.mock("@/app/(loja)/produto/_components/CardProduto", () => ({
    CardProduto: ({ produto }: { produto: { nome: string } }) => (
        <div data-testid="card-relacionado">{produto.nome}</div>
    ),
}));

import { ProdutosRelacionados } from "../_components/ProdutosRelacionados";
import { generateMetadata } from "../page";

describe("generateMetadata da página de produto", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("gera título, descrição com preço descontado e imagem OpenGraph do produto", async () => {
        mocks.buscarProdutoPorSlug.mockResolvedValue({
            id: 1,
            nome: "Antipulgas Cães 10 a 20kg",
            descricao: "Proteção eficaz por até 30 dias.",
            preco_centavos: 8990,
            desconto_percentual: 8,
            url_imagem: "https://res.cloudinary.com/demo/image/upload/antipulgas.png",
        });

        const metadata = await generateMetadata({
            params: Promise.resolve({ slug: "antipulgas-caes" }),
        });

        expect(metadata.title).toBe("Antipulgas Cães 10 a 20kg");
        expect(metadata.description).toBe(
            "Por R$ 81,99 (-8% OFF) — Proteção eficaz por até 30 dias."
        );
        expect(metadata.openGraph?.title).toBe("Antipulgas Cães 10 a 20kg | PetShop Store");
        expect(metadata.openGraph?.images).toEqual([
            {
                url: "https://res.cloudinary.com/demo/image/upload/f_jpg,q_auto:good,w_1200,h_630,c_pad,b_white/antipulgas.png",
                alt: "Antipulgas Cães 10 a 20kg",
                width: 1200,
                height: 630,
                type: "image/jpeg",
            },
        ]);
    });

    it("retorna fallback seguro quando o produto não existe ou o banco falha", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.buscarProdutoPorSlug.mockRejectedValue(new Error("db fora"));

        const metadata = await generateMetadata({
            params: Promise.resolve({ slug: "inexistente" }),
        });

        expect(metadata.title).toBe("Produto não encontrado");
        expect(consoleError).toHaveBeenCalled();

        consoleError.mockRestore();
    });
});

describe("ProdutosRelacionados", () => {
    afterEach(() => {
        cleanup();
    });

    it("não renderiza nada quando a lista está vazia", () => {
        const { container } = render(<ProdutosRelacionados produtos={[]} />);

        expect(container.firstChild).toBeNull();
    });

    it("exibe o título e os cards dos produtos relacionados", () => {
        render(
            <ProdutosRelacionados
                produtos={[
                    {
                        id: 2,
                        nome: "Ração Filhotes",
                        url_imagem: "https://res.cloudinary.com/demo/image/upload/racao.png",
                        preco_centavos: 7500,
                        desconto_percentual: 0,
                        estoque: 5,
                        slug: "racao-filhotes",
                    },
                    {
                        id: 3,
                        nome: "Petisco Natural",
                        url_imagem: "https://res.cloudinary.com/demo/image/upload/petisco.png",
                        preco_centavos: 2500,
                        desconto_percentual: 10,
                        estoque: 8,
                        slug: "petisco-natural",
                    },
                ]}
            />
        );

        expect(
            screen.getByRole("heading", { name: "Você também pode gostar" })
        ).toBeInTheDocument();
        expect(screen.getAllByTestId("card-relacionado")).toHaveLength(2);
        expect(screen.getByText("Ração Filhotes")).toBeInTheDocument();
        expect(screen.getByText("Petisco Natural")).toBeInTheDocument();
    });
});
