import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    refresh: vi.fn(),
    criarAvaliacao: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: mocks.refresh }),
}));

vi.mock("@/lib/acoes/avaliacao", () => ({
    criarAvaliacao: mocks.criarAvaliacao,
}));

import { AvaliacoesProduto } from "../AvaliacoesProduto";

describe("AvaliacoesProduto", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("exibe média com estrelas pintadas e estrelas individuais em cada avaliação", () => {
        render(
            <AvaliacoesProduto
                produtoId={10}
                mediaDasNotas={4.5}
                totalDeAvaliacoes={2}
                usuarioPodeAvaliar={false}
                avaliacoes={[
                    {
                        id: 1,
                        nota: 5,
                        comentario: "Excelente ração!",
                        criadoEm: "2026-12-01T12:00:00.000Z",
                        nomeAutor: "Maria",
                    },
                    {
                        id: 2,
                        nota: 4,
                        comentario: null,
                        criadoEm: "2026-12-02T12:00:00.000Z",
                        nomeAutor: "João",
                    },
                ]}
            />
        );

        expect(screen.getByRole("img", { name: "Nota 4,5 de 5" })).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "Nota 5,0 de 5" })).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "Nota 4,0 de 5" })).toBeInTheDocument();
        expect(screen.getByText("4,5 de 5")).toBeInTheDocument();
        expect(screen.getByText("Excelente ração!")).toBeInTheDocument();
    });

    it("permite avaliar clicando nas estrelas, mantém caixa de comentário estática e envia avaliação", async () => {
        mocks.criarAvaliacao.mockResolvedValue({ sucesso: true });

        render(
            <AvaliacoesProduto
                produtoId={10}
                mediaDasNotas={null}
                totalDeAvaliacoes={0}
                usuarioPodeAvaliar={true}
                avaliacoes={[]}
            />
        );

        fireEvent.click(
            screen.getByRole("button", { name: "Abrir formulário de avaliação" })
        );

        const caixaComentario = screen.getByLabelText("Comentário (opcional)");
        expect(caixaComentario).toHaveClass("resize-none");

        const estrela4 = screen.getByRole("radio", { name: "4 estrelas" });
        fireEvent.click(estrela4);
        expect(estrela4).toHaveAttribute("aria-checked", "true");
        expect(screen.getByText("4 de 5 — Muito bom")).toBeInTheDocument();

        fireEvent.change(caixaComentario, { target: { value: "Meu pet adorou!" } });
        fireEvent.click(screen.getByRole("button", { name: "Enviar avaliação" }));

        await waitFor(() => {
            expect(mocks.criarAvaliacao).toHaveBeenCalledWith({
                produtoId: 10,
                nota: 4,
                comentario: "Meu pet adorou!",
            });
            expect(mocks.refresh).toHaveBeenCalledTimes(1);
        });
    });
});
