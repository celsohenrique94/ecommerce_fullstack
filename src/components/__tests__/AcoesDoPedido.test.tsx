import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    refresh: vi.fn(),
    retomarPagamento: vi.fn(),
    cancelarPedido: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: mocks.refresh }),
}));

vi.mock("@/lib/acoes/meus-pedidos", () => ({
    retomarPagamento: mocks.retomarPagamento,
    cancelarPedido: mocks.cancelarPedido,
}));

import { AcoesDoPedido } from "../AcoesDoPedido";

describe("AcoesDoPedido", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("exibe mensagem amigável sem dar refresh quando retomarPagamento retorna erro GENERICO", async () => {
        const user = userEvent.setup();
        mocks.retomarPagamento.mockResolvedValue({ erro: "GENERICO" });

        render(<AcoesDoPedido pedidoId={42} />);

        await user.click(screen.getByRole("button", { name: "Pagar agora" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Não foi possível continuar o pagamento. Tente novamente."
        );
        expect(mocks.refresh).not.toHaveBeenCalled();
    });

    it("avisa quando o pedido já foi pago e atualiza a página", async () => {
        const user = userEvent.setup();
        mocks.retomarPagamento.mockResolvedValue({ erro: "PAGO" });

        render(<AcoesDoPedido pedidoId={42} />);

        await user.click(screen.getByRole("button", { name: "Pagar agora" }));

        expect(await screen.findByRole("alert")).toHaveTextContent("Este pedido já foi pago.");
        expect(mocks.refresh).toHaveBeenCalledTimes(1);
    });

    it("cancela o pedido após confirmação e atualiza a página", async () => {
        const user = userEvent.setup();
        const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
        mocks.cancelarPedido.mockResolvedValue({ ok: true });

        render(<AcoesDoPedido pedidoId={42} />);

        await user.click(screen.getByRole("button", { name: "Cancelar" }));

        expect(mocks.cancelarPedido).toHaveBeenCalledWith(42);
        expect(mocks.refresh).toHaveBeenCalledTimes(1);
        confirmSpy.mockRestore();
    });

    it("exibe alerta quando cancelarPedido falha inesperadamente", async () => {
        const user = userEvent.setup();
        const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
        mocks.cancelarPedido.mockRejectedValue(new Error("banco fora"));

        render(<AcoesDoPedido pedidoId={42} />);

        await user.click(screen.getByRole("button", { name: "Cancelar" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Não foi possível cancelar. Tente novamente."
        );
        confirmSpy.mockRestore();
    });
});
