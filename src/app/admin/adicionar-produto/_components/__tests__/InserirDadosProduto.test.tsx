import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    inserirProdutoNoBanco: vi.fn(),
    push: vi.fn(),
}));

vi.mock("@/lib/acoes/adicionar-produto", () => ({
    inserirProdutoNoBanco: mocks.inserirProdutoNoBanco,
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({
        push: mocks.push,
    }),
}));

import { InserirDadosProduto } from "../InserirDadosProduto";

const categorias = [{ id: 2, nome: "Racoes" }];

async function preencherCamposBasicos(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText("Nome"), "Racao Premium");
    await user.type(screen.getByLabelText("Slug (Ex: racao-cachorro)"), "racao-premium");
    await user.type(screen.getByLabelText("Descrição"), "Racao completa para caes");
    await user.type(screen.getByLabelText("Preço (digite o valor em centavos)"), "5000");
    await user.type(screen.getByLabelText("Estoque"), "10");
    await user.type(
        screen.getByLabelText("URL da imagem"),
        "https://res.cloudinary.com/demo/image/upload/racao.png"
    );
    await user.selectOptions(screen.getByLabelText("Categoria"), "2");
    await user.type(screen.getByLabelText("Característica 1"), "Peso");
    await user.type(screen.getByLabelText("Valor"), "10kg");
}

describe("InserirDadosProduto — desconto_percentual", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("inicia o campo Desconto (%) com valor padrão 0 e envia no payload", async () => {
        const user = userEvent.setup();
        mocks.inserirProdutoNoBanco.mockResolvedValue({ sucesso: true, produto: { id: 1 } });

        render(<InserirDadosProduto categorias={categorias} />);

        const campoDesconto = screen.getByLabelText("Desconto (%)");
        expect(campoDesconto).toHaveValue(0);

        await preencherCamposBasicos(user);
        await user.clear(campoDesconto);
        await user.type(campoDesconto, "20");
        await user.click(screen.getByRole("button", { name: "Cadastrar novo produto" }));

        await waitFor(() => {
            expect(mocks.inserirProdutoNoBanco).toHaveBeenCalledWith({
                novoProduto: expect.objectContaining({
                    desconto_percentual: 20,
                }),
            });
        });
        expect(mocks.push).toHaveBeenCalledWith("/admin");
    });

    it("barra envio quando o desconto fica vazio ou fora do intervalo 0 a 65", async () => {
        const user = userEvent.setup();
        render(<InserirDadosProduto categorias={categorias} />);

        await preencherCamposBasicos(user);
        const campoDesconto = screen.getByLabelText("Desconto (%)");

        await user.clear(campoDesconto);
        await user.click(screen.getByRole("button", { name: "Cadastrar novo produto" }));

        expect(
            screen.getByText("Informe um desconto inteiro entre 0 e 65.")
        ).toBeInTheDocument();
        expect(mocks.inserirProdutoNoBanco).not.toHaveBeenCalled();

        await user.type(campoDesconto, "66");
        await user.click(screen.getByRole("button", { name: "Cadastrar novo produto" }));

        expect(
            screen.getByText("Informe um desconto inteiro entre 0 e 65.")
        ).toBeInTheDocument();
        expect(mocks.inserirProdutoNoBanco).not.toHaveBeenCalled();
    });

    it("bloqueia envio quando nenhum detalhe foi preenchido", async () => {
        const user = userEvent.setup();
        render(<InserirDadosProduto categorias={categorias} />);

        await user.type(screen.getByLabelText("Nome"), "Racao Premium");
        await user.type(screen.getByLabelText("Slug (Ex: racao-cachorro)"), "racao-premium");
        await user.type(screen.getByLabelText("Descrição"), "Racao completa para caes");
        await user.type(screen.getByLabelText("Preço (digite o valor em centavos)"), "5000");
        await user.type(screen.getByLabelText("Estoque"), "10");
        await user.type(
            screen.getByLabelText("URL da imagem"),
            "https://res.cloudinary.com/demo/image/upload/racao.png"
        );
        await user.selectOptions(screen.getByLabelText("Categoria"), "2");
        await user.click(screen.getByRole("button", { name: "Cadastrar novo produto" }));

        expect(
            screen.getByText("Adicione pelo menos um detalhe do produto")
        ).toBeInTheDocument();
        expect(mocks.inserirProdutoNoBanco).not.toHaveBeenCalled();
    });

    it("destrava o botão e exibe alerta quando ocorre erro inesperado ao enviar", async () => {
        const user = userEvent.setup();
        mocks.inserirProdutoNoBanco.mockRejectedValue(new Error("falha de rede"));

        render(<InserirDadosProduto categorias={categorias} />);

        await preencherCamposBasicos(user);
        const botaoEnviar = screen.getByRole("button", { name: "Cadastrar novo produto" });
        await user.click(botaoEnviar);

        expect(
            await screen.findByText(
                "Não foi possível cadastrar o produto. Tente novamente."
            )
        ).toBeInTheDocument();
        expect(botaoEnviar).toBeEnabled();
    });
});
