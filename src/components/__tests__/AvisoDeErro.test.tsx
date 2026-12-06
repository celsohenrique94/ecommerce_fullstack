import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    useRouter: () => ({ refresh: mocks.refresh }),
}));

import { AvisoDeErro } from "../AvisoDeErro";

describe("AvisoDeErro", () => {
    beforeEach(() => {
        mocks.refresh.mockReset();
    });

    afterEach(() => {
        cleanup();
    });

    it("mostra a mensagem e recarrega a página ao tentar novamente", async () => {
        const usuario = userEvent.setup();
        render(<AvisoDeErro mensagem="Não foi possível carregar os dados." />);

        expect(screen.getByRole("alert")).toHaveTextContent(
            "Não foi possível carregar os dados."
        );

        await usuario.click(screen.getByRole("button", { name: "Tentar novamente" }));

        expect(mocks.refresh).toHaveBeenCalledTimes(1);
    });

    it("executa a ação recebida em vez de recarregar a página", async () => {
        const usuario = userEvent.setup();
        const tentarNovamente = vi.fn();
        render(
            <AvisoDeErro
                mensagem="Não foi possível carregar os dados."
                aoTentarNovamente={tentarNovamente}
            />
        );

        await usuario.click(screen.getByRole("button", { name: "Tentar novamente" }));

        expect(tentarNovamente).toHaveBeenCalledTimes(1);
        expect(mocks.refresh).not.toHaveBeenCalled();
    });
});
