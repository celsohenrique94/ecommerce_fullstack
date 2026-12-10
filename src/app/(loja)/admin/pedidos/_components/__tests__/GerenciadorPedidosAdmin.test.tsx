import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    push: vi.fn(),
    refresh: vi.fn(),
    atualizarStatusEntregaPedido: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));

vi.mock("@/lib/acoes/admin-pedidos", () => ({
    atualizarStatusEntregaPedido: mocks.atualizarStatusEntregaPedido,
}));

import type { PedidoAdminSerializado } from "@/lib/dados/admin-pedidos";

import { GerenciadorPedidosAdmin } from "../GerenciadorPedidosAdmin";

const pedidosDeTeste: PedidoAdminSerializado[] = [
    {
        id: 20,
        status: "PAGO",
        statusEntrega: "AGUARDANDO_ENVIO",
        totalCentavos: 19900,
        freteCentavos: 1000,
        descontoCupomCentavos: 2100,
        codigoCupom: "PET10",
        cepEntrega: "83005000",
        cidadeEntrega: "São José dos Pinhais",
        ufEntrega: "PR",
        criadoEmIso: "2026-12-08T15:00:00.000Z",
        clienteNome: "Maria Silva",
        clienteEmail: "maria@exemplo.com",
        itens: [
            {
                produtoId: 1,
                nomeProduto: "Ração Premium",
                quantidade: 1,
                precoUnidadeCentavos: 21000,
            },
        ],
    },
    {
        id: 19,
        status: "PENDENTE",
        statusEntrega: "AGUARDANDO_ENVIO",
        totalCentavos: 5000,
        freteCentavos: 1500,
        descontoCupomCentavos: 0,
        codigoCupom: null,
        cepEntrega: "01001000",
        cidadeEntrega: "São Paulo",
        ufEntrega: "SP",
        criadoEmIso: "2026-12-07T15:00:00.000Z",
        clienteNome: "João Souza",
        clienteEmail: "joao@exemplo.com",
        itens: [
            {
                produtoId: 2,
                nomeProduto: "Coleira Azul",
                quantidade: 1,
                precoUnidadeCentavos: 3500,
            },
        ],
    },
];

describe("GerenciadorPedidosAdmin", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("filtra pedidos por busca, status de pagamento e exibe seletor de entrega apenas em pedidos pagos", async () => {
        const user = userEvent.setup();

        render(<GerenciadorPedidosAdmin pedidos={pedidosDeTeste} />);

        expect(screen.getByText("Pedido #20")).toBeInTheDocument();
        expect(screen.getByText("Pedido #19")).toBeInTheDocument();
        expect(
            screen.getByRole("combobox", { name: "Status de entrega do pedido 20" })
        ).toBeInTheDocument();
        expect(
            screen.queryByRole("combobox", { name: "Status de entrega do pedido 19" })
        ).not.toBeInTheDocument();

        await user.selectOptions(
            screen.getByRole("combobox", { name: "Filtrar por status de pagamento" }),
            "PENDENTE"
        );
        expect(screen.queryByText("Pedido #20")).not.toBeInTheDocument();
        expect(screen.getByText("Pedido #19")).toBeInTheDocument();

        await user.selectOptions(
            screen.getByRole("combobox", { name: "Filtrar por status de pagamento" }),
            "TODOS"
        );
        await user.type(screen.getByRole("searchbox", { name: "Buscar pedidos" }), "PET10");
        expect(screen.getByText("Pedido #20")).toBeInTheDocument();
        expect(screen.queryByText("Pedido #19")).not.toBeInTheDocument();
    });

    it("atualiza o status de entrega de um pedido pago e exibe feedback de sucesso", async () => {
        const user = userEvent.setup();
        mocks.atualizarStatusEntregaPedido.mockResolvedValue({
            sucesso: true,
            alterado: true,
            statusEntrega: "ENVIADO",
        });

        render(<GerenciadorPedidosAdmin pedidos={pedidosDeTeste} />);

        await user.selectOptions(
            screen.getByRole("combobox", { name: "Status de entrega do pedido 20" }),
            "ENVIADO"
        );
        await user.click(screen.getByRole("button", { name: "Atualizar" }));

        await waitFor(() => {
            expect(mocks.atualizarStatusEntregaPedido).toHaveBeenCalledWith({
                pedidoId: 20,
                statusEntrega: "ENVIADO",
            });
        });

        expect(screen.getByRole("status")).toHaveTextContent(
            "Status de entrega atualizado!"
        );
        expect(mocks.refresh).toHaveBeenCalledTimes(1);
    });

    it("exibe alerta amigável quando a atualização de entrega falha inesperadamente", async () => {
        const user = userEvent.setup();
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.atualizarStatusEntregaPedido.mockRejectedValue(new Error("db offline"));

        render(<GerenciadorPedidosAdmin pedidos={pedidosDeTeste} />);

        await user.selectOptions(
            screen.getByRole("combobox", { name: "Status de entrega do pedido 20" }),
            "ENTREGUE"
        );
        await user.click(screen.getByRole("button", { name: "Atualizar" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Não foi possível atualizar o status de entrega. Tente novamente."
        );
        expect(mocks.refresh).not.toHaveBeenCalled();

        consoleError.mockRestore();
    });

    it("pagina pedidos de 10 em 10, carrega mais ao clicar e reinicia ao mudar filtro", async () => {
        const user = userEvent.setup();
        const muitosPedidos: PedidoAdminSerializado[] = Array.from({ length: 12 }, (_, indice) => {
            const id = 12 - indice;
            return {
                ...pedidosDeTeste[0],
                id,
                clienteNome: `Cliente ${id}`,
                clienteEmail: `cliente${id}@exemplo.com`,
            };
        });

        render(<GerenciadorPedidosAdmin pedidos={muitosPedidos} />);

        expect(screen.getByText("Pedido #12")).toBeInTheDocument();
        expect(screen.getByText("Pedido #3")).toBeInTheDocument();
        expect(screen.queryByText("Pedido #2")).not.toBeInTheDocument();
        expect(screen.getByText("Mostrando 10 de 12 pedidos")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Carregar mais" }));

        expect(screen.getByText("Pedido #1")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();

        await user.selectOptions(
            screen.getByRole("combobox", { name: "Filtrar por status de pagamento" }),
            "PAGO"
        );

        expect(screen.getByText("Mostrando 10 de 12 pedidos")).toBeInTheDocument();
        expect(screen.queryByText("Pedido #1")).not.toBeInTheDocument();
    });
});
