import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    push: vi.fn(),
    refresh: vi.fn(),
    editarRegistroCategoria: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({
        push: mocks.push,
        refresh: mocks.refresh,
    }),
}));

vi.mock("@/lib/acoes/editar-categoria", () => ({
    EditarRegistroCategoria: mocks.editarRegistroCategoria,
}));

import { AlterarDadosCategoria } from "../AlterarDadosCategoria";

const categoriasDeTeste = [
    {
        id: 1,
        nome: "Cães",
        slug: "caes",
        url_banner: "https://res.cloudinary.com/demo/image/upload/caes.png",
    },
];

describe("AlterarDadosCategoria", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("envia os dados alterados e exibe mensagem de sucesso", async () => {
        const user = userEvent.setup();
        mocks.editarRegistroCategoria.mockResolvedValue({
            sucesso: true,
            alterado: true,
        });

        render(<AlterarDadosCategoria categorias={categoriasDeTeste} />);

        await user.selectOptions(screen.getByLabelText("Categoria"), "1");
        const campoNome = screen.getByLabelText("Nome");
        await user.clear(campoNome);
        await user.type(campoNome, "Cachorros");

        await user.click(screen.getByRole("button", { name: "Editar categoria" }));

        await waitFor(() => {
            expect(mocks.editarRegistroCategoria).toHaveBeenCalledWith({
                categoriaSelecionada: {
                    id: 1,
                    nome: "Cachorros",
                    slug: "caes",
                    url_banner: "https://res.cloudinary.com/demo/image/upload/caes.png",
                },
            });
        });

        expect(screen.getByText("Categoria atualizada com sucesso!")).toBeInTheDocument();
        expect(mocks.refresh).toHaveBeenCalledTimes(1);
    });

    it("exibe alerta amigável e destrava o botão quando ocorre erro inesperado ao enviar", async () => {
        const user = userEvent.setup();
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.editarRegistroCategoria.mockRejectedValue(new Error("banco indisponível"));

        render(<AlterarDadosCategoria categorias={categoriasDeTeste} />);

        await user.selectOptions(screen.getByLabelText("Categoria"), "1");
        const campoNome = screen.getByLabelText("Nome");
        await user.clear(campoNome);
        await user.type(campoNome, "Cachorros");

        const botaoEnviar = screen.getByRole("button", { name: "Editar categoria" });
        await user.click(botaoEnviar);

        expect(
            await screen.findByText("Não foi possível salvar as alterações. Tente novamente.")
        ).toBeInTheDocument();
        expect(botaoEnviar).not.toBeDisabled();
        expect(mocks.refresh).not.toHaveBeenCalled();

        consoleError.mockRestore();
    });
});
