import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    editarRegistroProduto: vi.fn(),
    push: vi.fn(),
    refresh: vi.fn(),
}));

vi.mock("@/lib/acoes/editar-produto", () => ({
    EditarRegistroProduto: mocks.editarRegistroProduto,
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({
        push: mocks.push,
        refresh: mocks.refresh,
    }),
}));

import { AlterarDadosProduto } from "../AlterarDadosProduto";

const produtos = [
    {
        id: 1,
        nome: "Racao",
        slug: "racao",
        descricao: "Racao premium para caes adultos",
        detalhes: { peso: "10kg" },
        preco_centavos: 5000,
        desconto_percentual: 15,
        estoque: 10,
        url_imagem: "https://res.cloudinary.com/demo/image/upload/racao.png",
        categoria_id: 2,
        ativo: true,
    },
    {
        id: 2,
        nome: "Brinquedo",
        slug: "brinquedo",
        descricao: "Brinquedo resistente para caes",
        detalhes: { material: "nylon" },
        preco_centavos: 2500,
        desconto_percentual: 0,
        estoque: 4,
        url_imagem: "https://res.cloudinary.com/demo/image/upload/brinquedo.png",
        categoria_id: 3,
        ativo: false,
    },
];

const categorias = [
    { id: 2, nome: "Racoes" },
    { id: 3, nome: "Brinquedos" },
];

function renderizarFormulario() {
    return render(<AlterarDadosProduto produtos={produtos} categorias={categorias} />);
}

describe("AlterarDadosProduto", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("mostra os campos somente depois de selecionar um produto", async () => {
        const user = userEvent.setup();
        renderizarFormulario();

        expect(screen.queryByLabelText("Nome")).not.toBeInTheDocument();
        expect(screen.getByLabelText("Produto")).toBeInTheDocument();

        await user.selectOptions(screen.getByLabelText("Produto"), "1");

        expect(screen.getByLabelText("Nome")).toHaveValue("Racao");
        expect(screen.getByLabelText("Slug (Ex: racao-cachorro)")).toHaveValue("racao");
        expect(screen.getByLabelText("Descrição")).toHaveValue(
            "Racao premium para caes adultos"
        );
        expect(screen.getByLabelText("Preço (em centavos)")).toHaveValue(5000);
        expect(screen.getByLabelText("Desconto (%)")).toHaveValue(15);
        expect(screen.getByLabelText("Estoque")).toHaveValue(10);
        expect(screen.getByLabelText("URL da imagem")).toHaveValue(
            "https://res.cloudinary.com/demo/image/upload/racao.png"
        );
        expect(screen.getByLabelText("Categoria")).toHaveValue("2");
        expect(screen.getByLabelText("Situação")).toHaveValue("1");
        expect(screen.getByLabelText("Característica 1")).toHaveValue("peso");
        expect(screen.getByLabelText("Valor")).toHaveValue("10kg");
    });

    it("mantém o botão desabilitado quando não há alteração", async () => {
        const user = userEvent.setup();
        renderizarFormulario();

        await user.selectOptions(screen.getByLabelText("Produto"), "1");

        expect(screen.getByRole("button", { name: "Editar produto" })).toBeDisabled();
    });

    it("envia os dados alterados e atualiza a página", async () => {
        const user = userEvent.setup();
        mocks.editarRegistroProduto.mockResolvedValue({
            sucesso: true,
            alterado: true,
            produto: {},
        });

        renderizarFormulario();

        await user.selectOptions(screen.getByLabelText("Produto"), "1");

        const nome = screen.getByLabelText("Nome");
        await user.clear(nome);
        await user.type(nome, "Racao Premium");

        await user.click(screen.getByRole("button", { name: "Editar produto" }));

        await waitFor(() => {
            expect(mocks.editarRegistroProduto).toHaveBeenCalledWith({
                produtoSelecionado: {
                    id: 1,
                    nome: "Racao Premium",
                    slug: "racao",
                    descricao: "Racao premium para caes adultos",
                    detalhes: { peso: "10kg" },
                    preco_centavos: 5000,
                    desconto_percentual: 15,
                    estoque: 10,
                    url_imagem: "https://res.cloudinary.com/demo/image/upload/racao.png",
                    categoria_id: 2,
                    ativo: true,
                },
            });
        });

        expect(mocks.refresh).toHaveBeenCalledTimes(1);
        expect(screen.getByRole("status")).toHaveTextContent(
            "Produto atualizado com sucesso!"
        );
    });

    it("exibe erro de campo retornado pela action", async () => {
        const user = userEvent.setup();
        mocks.editarRegistroProduto.mockResolvedValue({
            sucesso: false,
            campo: "slug",
            erro: "Slug duplicado",
        });

        renderizarFormulario();

        await user.selectOptions(screen.getByLabelText("Produto"), "1");

        const slug = screen.getByLabelText("Slug (Ex: racao-cachorro)");
        await user.clear(slug);
        await user.type(slug, "racao-premium");

        await user.click(screen.getByRole("button", { name: "Editar produto" }));

        expect(await screen.findByText("Slug duplicado")).toBeInTheDocument();
        expect(mocks.refresh).not.toHaveBeenCalled();
    });

    it("exibe erro geral retornado pela action", async () => {
        const user = userEvent.setup();
        mocks.editarRegistroProduto.mockResolvedValue({
            sucesso: false,
            erro: "Falha interna ao salvar",
        });

        renderizarFormulario();

        await user.selectOptions(screen.getByLabelText("Produto"), "1");

        const nome = screen.getByLabelText("Nome");
        await user.clear(nome);
        await user.type(nome, "Outro nome");

        await user.click(screen.getByRole("button", { name: "Editar produto" }));

        expect(await screen.findByText("Falha interna ao salvar")).toBeInTheDocument();
        expect(mocks.refresh).not.toHaveBeenCalled();
    });

    it("bloqueia envio com desconto vazio ou fora de 0 a 65", async () => {
        const user = userEvent.setup();
        renderizarFormulario();

        await user.selectOptions(screen.getByLabelText("Produto"), "1");

        const campoDesconto = screen.getByLabelText("Desconto (%)");
        await user.clear(campoDesconto);
        await user.click(screen.getByRole("button", { name: "Editar produto" }));

        expect(
            screen.getByText("Informe um desconto inteiro entre 0 e 65.")
        ).toBeInTheDocument();
        expect(mocks.editarRegistroProduto).not.toHaveBeenCalled();

        await user.type(campoDesconto, "70");
        await user.click(screen.getByRole("button", { name: "Editar produto" }));

        expect(
            screen.getByText("Informe um desconto inteiro entre 0 e 65.")
        ).toBeInTheDocument();
        expect(mocks.editarRegistroProduto).not.toHaveBeenCalled();
    });

    it("recarrega os campos ao trocar o produto selecionado", async () => {
        const user = userEvent.setup();
        renderizarFormulario();

        await user.selectOptions(screen.getByLabelText("Produto"), "1");
        expect(screen.getByLabelText("Nome")).toHaveValue("Racao");

        await user.selectOptions(screen.getByLabelText("Produto"), "2");

        expect(screen.getByLabelText("Nome")).toHaveValue("Brinquedo");
        expect(screen.getByLabelText("Slug (Ex: racao-cachorro)")).toHaveValue("brinquedo");
        expect(screen.getByLabelText("Situação")).toHaveValue("0");
        expect(screen.getByLabelText("Característica 1")).toHaveValue("material");
        expect(screen.getByLabelText("Valor")).toHaveValue("nylon");
    });

    it("destrava o botão e exibe alerta quando ocorre erro inesperado ao salvar", async () => {
        const user = userEvent.setup();
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.editarRegistroProduto.mockRejectedValue(new Error("banco indisponível"));

        renderizarFormulario();

        await user.selectOptions(screen.getByLabelText("Produto"), "1");
        const nome = screen.getByLabelText("Nome");
        await user.clear(nome);
        await user.type(nome, "Racao Atualizada");

        const botao = screen.getByRole("button", { name: "Editar produto" });
        await user.click(botao);

        expect(
            await screen.findByText("Não foi possível salvar as alterações. Tente novamente.")
        ).toBeInTheDocument();
        expect(botao).not.toBeDisabled();
        expect(mocks.refresh).not.toHaveBeenCalled();

        consoleError.mockRestore();
    });
});
