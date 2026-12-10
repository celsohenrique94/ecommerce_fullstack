import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/AcoesDoPedido", () => ({
    AcoesDoPedido: ({ pedidoId }: { pedidoId: number }) => (
        <div data-testid={`acoes-pedido-${pedidoId}`}>Ações</div>
    ),
}));

import {
    ListaPedidosCliente,
    type PedidoClienteSerializado,
} from "../ListaPedidosCliente";

function criarPedidos(quantidade: number): PedidoClienteSerializado[] {
    return Array.from({ length: quantidade }, (_, indice) => {
        const id = quantidade - indice;
        return {
            id,
            status: "PAGO",
            statusEntrega: "AGUARDANDO_ENVIO",
            totalCentavos: 9900,
            freteCentavos: 0,
            descontoCupomCentavos: 0,
            codigoCupom: null,
            cidadeEntrega: "Curitiba",
            ufEntrega: "PR",
            criadoEmIso: "2026-12-08T15:00:00.000Z",
            itens: [
                {
                    produtoId: 1,
                    nomeProduto: `Ração Especial ${id}`,
                    quantidade: 1,
                    precoUnidadeCentavos: 9900,
                },
            ],
        };
    });
}

describe("ListaPedidosCliente", () => {
    afterEach(() => {
        cleanup();
    });

    it("exibe estado vazio quando o cliente ainda não possui pedidos", () => {
        render(<ListaPedidosCliente pedidos={[]} />);

        expect(screen.getByText(/Você ainda não fez nenhum pedido/)).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Ver produtos" })).toHaveAttribute("href", "/produto");
        expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
    });

    it("pagina pedidos de 10 em 10 e carrega o restante ao clicar em Carregar mais", () => {
        const pedidos = criarPedidos(12);

        render(<ListaPedidosCliente pedidos={pedidos} />);

        expect(screen.getByText("12 pedidos")).toBeInTheDocument();
        expect(screen.getByText("Pedido #12")).toBeInTheDocument();
        expect(screen.getByText("Pedido #3")).toBeInTheDocument();
        expect(screen.queryByText("Pedido #2")).not.toBeInTheDocument();
        expect(screen.getByText("Mostrando 10 de 12 pedidos")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));

        expect(screen.getByText("Pedido #2")).toBeInTheDocument();
        expect(screen.getByText("Pedido #1")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
    });
});
