import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
    default: ({ href, children }: { href: string; children: React.ReactNode }) => (
        <a href={href}>{children}</a>
    ),
}));

vi.mock("@/components/EstruturaLoja", () => ({
    EstruturaLoja: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import PaginaNaoEncontrada from "../not-found";

describe("PaginaNaoEncontrada", () => {
    afterEach(() => {
        cleanup();
    });

    it("exibe aviso de página não encontrada com atalhos para a home e produtos", () => {
        render(<PaginaNaoEncontrada />);

        expect(screen.getByText("Erro 404")).toBeInTheDocument();
        expect(
            screen.getByRole("heading", { name: "Página não encontrada" })
        ).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Ir para a página inicial" })).toHaveAttribute(
            "href",
            "/"
        );
        expect(screen.getByRole("link", { name: "Ver produtos" })).toHaveAttribute(
            "href",
            "/produto"
        );
    });
});
