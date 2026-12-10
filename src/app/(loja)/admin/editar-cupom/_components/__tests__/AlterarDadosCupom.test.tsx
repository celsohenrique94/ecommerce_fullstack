import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    push: vi.fn(),
    refresh: vi.fn(),
    EditarRegistroCupom: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));

vi.mock("@/lib/acoes/editar-cupom", () => ({
    EditarRegistroCupom: mocks.EditarRegistroCupom,
}));

import { AlterarDadosCupom } from "../AlterarDadosCupom";

const cuponsDeTeste = [
    {
        id: 1,
        codigo: "PET10",
        desconto_percentual: 10,
        valor_minimo_centavos: 10000,
        valido_ate: "2026-12-31",
        ativo: true,
    },
];

describe("AlterarDadosCupom", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        cleanup();
    });

    it("não exibe alerta de erro antes ou depois de selecionar um cupom", async () => {
        const user = userEvent.setup();
        render(<AlterarDadosCupom cupons={cuponsDeTeste} />);

        expect(screen.queryByRole("alert")).not.toBeInTheDocument();

        await user.selectOptions(screen.getByLabelText("Cupom"), "1");

        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        expect(screen.getByLabelText("Código")).toHaveValue("PET10");
    });

    it("salva o cupom alterado e exibe mensagem de sucesso", async () => {
        const user = userEvent.setup();
        mocks.EditarRegistroCupom.mockResolvedValue({ sucesso: true, alterado: true });

        render(<AlterarDadosCupom cupons={cuponsDeTeste} />);

        await user.selectOptions(screen.getByLabelText("Cupom"), "1");
        const campoDesconto = screen.getByLabelText("Desconto (%) — 1 a 20");
        await user.clear(campoDesconto);
        await user.type(campoDesconto, "15");
        await user.click(screen.getByRole("button", { name: "Editar cupom" }));

        await waitFor(() => {
            expect(mocks.EditarRegistroCupom).toHaveBeenCalledWith({
                cupomSelecionado: {
                    id: 1,
                    codigo: "PET10",
                    desconto_percentual: 15,
                    valor_minimo_centavos: 10000,
                    valido_ate: "2026-12-31",
                    ativo: true,
                },
            });
            expect(mocks.refresh).toHaveBeenCalledTimes(1);
        });
        expect(screen.getByRole("status")).toHaveTextContent("Cupom atualizado com sucesso!");
    });

    it("exibe alerta amigável e destrava o botão quando ocorre erro inesperado", async () => {
        const user = userEvent.setup();
        mocks.EditarRegistroCupom.mockRejectedValue(new Error("db offline"));

        render(<AlterarDadosCupom cupons={cuponsDeTeste} />);

        await user.selectOptions(screen.getByLabelText("Cupom"), "1");
        const campoDesconto = screen.getByLabelText("Desconto (%) — 1 a 20");
        await user.clear(campoDesconto);
        await user.type(campoDesconto, "12");
        await user.click(screen.getByRole("button", { name: "Editar cupom" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Não foi possível atualizar o cupom. Tente novamente."
        );
        expect(screen.getByRole("button", { name: "Editar cupom" })).not.toBeDisabled();
    });
});
