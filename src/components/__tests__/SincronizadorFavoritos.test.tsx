import { StrictMode } from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    authState: {
        isLoaded: true,
        isSignedIn: true,
        userId: "user_1" as string | null,
    },
    buscarIdsFavoritosDoUsuario: vi.fn(),
}));

vi.mock("@clerk/nextjs", () => ({
    useAuth: () => mocks.authState,
}));

vi.mock("@/lib/acoes/favoritos", () => ({
    buscarIdsFavoritosDoUsuario: mocks.buscarIdsFavoritosDoUsuario,
}));

import { usarFavoritos } from "@/lib/favoritos/favoritos";

import { SincronizadorFavoritos } from "../SincronizadorFavoritos";

describe("SincronizadorFavoritos", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        usarFavoritos.getState().limpar();
        mocks.authState = {
            isLoaded: true,
            isSignedIn: true,
            userId: "user_1",
        };
    });

    afterEach(() => {
        cleanup();
    });

    it("sincroniza os IDs favoritos mesmo sob React StrictMode", async () => {
        mocks.buscarIdsFavoritosDoUsuario.mockResolvedValue({
            sucesso: true,
            ids: [10, 20],
        });

        render(
            <StrictMode>
                <SincronizadorFavoritos />
            </StrictMode>
        );

        await waitFor(() => {
            expect(usarFavoritos.getState().ids).toEqual([10, 20]);
        });
        expect(usarFavoritos.getState().usuarioAutenticadoId).toBe("user_1");
    });

    it("limpa os favoritos ao trocar diretamente de usuário ou ao sair", async () => {
        mocks.buscarIdsFavoritosDoUsuario
            .mockResolvedValueOnce({ sucesso: true, ids: [1, 2] })
            .mockResolvedValueOnce({ sucesso: true, ids: [99] });

        const { rerender } = render(<SincronizadorFavoritos />);

        await waitFor(() => {
            expect(usarFavoritos.getState().ids).toEqual([1, 2]);
        });

        mocks.authState = { isLoaded: true, isSignedIn: true, userId: "user_2" };
        rerender(<SincronizadorFavoritos />);

        await waitFor(() => {
            expect(usarFavoritos.getState().ids).toEqual([99]);
        });

        mocks.authState = { isLoaded: true, isSignedIn: false, userId: null };
        rerender(<SincronizadorFavoritos />);

        await waitFor(() => {
            expect(usarFavoritos.getState().ids).toEqual([]);
            expect(usarFavoritos.getState().usuarioAutenticadoId).toBeNull();
        });
    });
});
