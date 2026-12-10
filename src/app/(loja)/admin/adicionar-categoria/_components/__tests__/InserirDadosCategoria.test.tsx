import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    push: vi.fn(),
    inserirCategoriaNoBanco: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ push: mocks.push }),
}));

vi.mock("@/lib/acoes/adicionar-categoria", () => ({
    inserirCategoriaNoBanco: mocks.inserirCategoriaNoBanco,
}));

vi.mock("@/app/(loja)/admin/_components/CampoImagemAdmin", () => ({
    CampoImagemAdmin: ({
        id,
        label,
        value,
        onChange,
        msgErro,
    }: {
        id: string;
        label: string;
        value: string;
        onChange: (valor: string) => void;
        msgErro?: string;
    }) => (
        <div>
            <label htmlFor={id}>{label}</label>
            <input id={id} value={value} onChange={(e) => onChange(e.target.value)} />
            {msgErro && <p role="alert">{msgErro}</p>}
        </div>
    ),
}));

import { InserirDadosCategoria } from "../InserirDadosCategoria";

const URL_VALIDA = "https://res.cloudinary.com/demo/image/upload/categorias/racoes.jpg";

describe("InserirDadosCategoria", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("bloqueia envio quando campos obrigatórios estão vazios", async () => {
        const user = userEvent.setup();
        render(<InserirDadosCategoria />);

        await user.click(screen.getByRole("button", { name: "Cadastrar nova categoria" }));

        expect(screen.getByText("Informe o nome da categoria")).toBeInTheDocument();
        expect(screen.getByText("Informe o slug da categoria")).toBeInTheDocument();
        expect(screen.getByText("Informe a URL do banner")).toBeInTheDocument();
        expect(mocks.inserirCategoriaNoBanco).not.toHaveBeenCalled();
    });

    it("envia a categoria válida e redireciona para /admin", async () => {
        const user = userEvent.setup();
        mocks.inserirCategoriaNoBanco.mockResolvedValue({ sucesso: true });

        render(<InserirDadosCategoria />);

        await user.type(screen.getByLabelText("Nome"), "Rações");
        await user.type(screen.getByLabelText("Slug (Ex: racoes)"), "racoes");
        await user.type(screen.getByLabelText("URL do banner"), URL_VALIDA);
        await user.click(screen.getByRole("button", { name: "Cadastrar nova categoria" }));

        await waitFor(() => {
            expect(mocks.inserirCategoriaNoBanco).toHaveBeenCalledWith({
                novaCategoria: {
                    nome: "Rações",
                    slug: "racoes",
                    url_banner: URL_VALIDA,
                },
            });
            expect(mocks.push).toHaveBeenCalledWith("/admin");
        });
    });

    it("exibe alerta amigável e destrava o botão quando ocorre erro inesperado", async () => {
        const user = userEvent.setup();
        mocks.inserirCategoriaNoBanco.mockRejectedValue(new Error("db offline"));

        render(<InserirDadosCategoria />);

        await user.type(screen.getByLabelText("Nome"), "Rações");
        await user.type(screen.getByLabelText("Slug (Ex: racoes)"), "racoes");
        await user.type(screen.getByLabelText("URL do banner"), URL_VALIDA);
        await user.click(screen.getByRole("button", { name: "Cadastrar nova categoria" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Não foi possível cadastrar a categoria. Tente novamente."
        );
        expect(
            screen.getByRole("button", { name: "Cadastrar nova categoria" })
        ).not.toBeDisabled();
    });
});
