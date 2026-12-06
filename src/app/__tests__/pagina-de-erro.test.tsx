import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
    default: ({ href, children }: { href: string; children: React.ReactNode }) => (
        <a href={href}>{children}</a>
    ),
}));

import PaginaComErro from "../error";

describe("Página de erro", () => {
    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("mostra uma mensagem amigável e permite tentar renderizar novamente", async () => {
        const usuario = userEvent.setup();
        const reset = vi.fn();
        vi.spyOn(console, "error").mockImplementation(() => {});

        render(<PaginaComErro error={new Error("falha no banco")} reset={reset} />);

        expect(
            screen.getByRole("heading", { name: "Não foi possível carregar esta página" })
        ).toBeInTheDocument();

        await usuario.click(screen.getByRole("button", { name: "Tentar novamente" }));

        expect(reset).toHaveBeenCalledTimes(1);
    });

    it("oferece um caminho de volta para a página inicial", () => {
        vi.spyOn(console, "error").mockImplementation(() => {});

        render(<PaginaComErro error={new Error("falha")} reset={vi.fn()} />);

        expect(
            screen.getByRole("link", { name: "Ir para a página inicial" })
        ).toHaveAttribute("href", "/");
    });
});
