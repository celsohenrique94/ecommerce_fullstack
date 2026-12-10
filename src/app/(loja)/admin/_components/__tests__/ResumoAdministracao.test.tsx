import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    connection: vi.fn(),
    buscarResumoAdministracao: vi.fn(),
}));

vi.mock("next/server", () => ({
    connection: mocks.connection,
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("next/link", () => ({
    default: ({ href, children }: { href: string; children: React.ReactNode }) => (
        <a href={href}>{children}</a>
    ),
}));

vi.mock("@/lib/dados/admin-pedidos", () => ({
    buscarResumoAdministracao: mocks.buscarResumoAdministracao,
}));

import { ResumoAdministracao } from "../ResumoAdministracao";

describe("ResumoAdministracao", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.connection.mockResolvedValue(undefined);
    });

    afterEach(() => {
        cleanup();
    });

    it("exibe faturamento de 30 dias, total geral, entregas em andamento e alertas de estoque", async () => {
        mocks.buscarResumoAdministracao.mockResolvedValue({
            faturamentoTotalCentavos: 250000,
            totalPedidosPagos: 10,
            faturamentoUltimos30DiasCentavos: 80000,
            pedidosPagosUltimos30Dias: 3,
            pedidosAguardandoEntrega: 4,
            produtosEstoqueBaixo: [
                { id: 1, nome: "Antipulgas", estoque: 0 },
                { id: 2, nome: "Aquário 20L", estoque: 3 },
            ],
        });

        render(await ResumoAdministracao());

        expect(screen.getByText("Faturamento (últimos 30 dias)")).toBeInTheDocument();
        expect(screen.getByText("R$ 800,00")).toBeInTheDocument();
        expect(screen.getByText("R$ 2.500,00")).toBeInTheDocument();
        expect(screen.getByText("Antipulgas")).toBeInTheDocument();
        expect(screen.getByText("Esgotado")).toBeInTheDocument();
        expect(screen.getByText("Aquário 20L")).toBeInTheDocument();
        expect(screen.getByText("3 uns.")).toBeInTheDocument();
    });

    it("exibe aviso de erro sem quebrar o painel quando o banco falha", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.buscarResumoAdministracao.mockRejectedValue(new Error("db offline"));

        render(await ResumoAdministracao());

        expect(
            screen.getByText("Não foi possível carregar o resumo da loja agora.")
        ).toBeInTheDocument();
        expect(consoleError).toHaveBeenCalled();

        consoleError.mockRestore();
    });
});
