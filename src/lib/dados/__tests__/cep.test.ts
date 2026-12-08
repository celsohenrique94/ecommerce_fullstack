import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    cacheLife: vi.fn(),
    fetch: vi.fn(),
}));

vi.mock("next/cache", () => ({
    cacheLife: mocks.cacheLife,
}));

import { consultarEnderecoNoViaCep } from "../cep";

describe("consultarEnderecoNoViaCep", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.stubGlobal("fetch", mocks.fetch);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("retorna endereço normalizado quando o ViaCEP responde com cidade e UF válidas", async () => {
        mocks.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({
                localidade: " Curitiba ",
                uf: " pr ",
            }),
        });

        const resultado = await consultarEnderecoNoViaCep("80010000");

        expect(mocks.cacheLife).toHaveBeenCalledWith("days");
        expect(resultado).toEqual({
            cep: "80010000",
            cidade: "Curitiba",
            uf: "PR",
        });
    });

    it("retorna null quando o ViaCEP indica que o CEP não existe", async () => {
        mocks.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ erro: true }),
        });

        const resultado = await consultarEnderecoNoViaCep("00000000");

        expect(resultado).toBeNull();
    });

    it("lança erro quando o ViaCEP retorna status HTTP de falha (para não cachear erro transitório)", async () => {
        mocks.fetch.mockResolvedValue({
            ok: false,
            status: 503,
        });

        await expect(consultarEnderecoNoViaCep("80010000")).rejects.toThrow("503");
    });

    it("lança erro quando a UF retornada é inválida", async () => {
        mocks.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({
                localidade: "Cidade",
                uf: "XX",
            }),
        });

        await expect(consultarEnderecoNoViaCep("80010000")).rejects.toThrow(
            "UF ou cidade inválida"
        );
    });
});
