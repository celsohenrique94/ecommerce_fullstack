import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    consultarEnderecoNoViaCep: vi.fn(),
}));

vi.mock("@/lib/dados/cep", () => ({
    consultarEnderecoNoViaCep: mocks.consultarEnderecoNoViaCep,
}));

import { consultarFretePorCep } from "../frete";

describe("consultarFretePorCep", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("rejeita CEP inválido ou não string sem consultar o ViaCEP", async () => {
        const resultado = await consultarFretePorCep("1234");
        const resultadoNulo = await consultarFretePorCep(null as unknown as string);

        expect(resultado).toEqual({
            sucesso: false,
            codigo: "CEP_INVALIDO",
            erro: "Informe um CEP válido com 8 dígitos.",
        });
        expect(resultadoNulo).toEqual({
            sucesso: false,
            codigo: "CEP_INVALIDO",
            erro: "Informe um CEP válido com 8 dígitos.",
        });
        expect(mocks.consultarEnderecoNoViaCep).not.toHaveBeenCalled();
    });

    it("retorna cidade, UF, região, prazo e valor para CEP válido", async () => {
        mocks.consultarEnderecoNoViaCep.mockResolvedValue({
            cep: "83005000",
            cidade: "São José dos Pinhais",
            uf: "PR",
        });

        const resultado = await consultarFretePorCep("83005-000");

        expect(mocks.consultarEnderecoNoViaCep).toHaveBeenCalledWith("83005000");
        expect(resultado).toEqual({
            sucesso: true,
            dados: {
                cep: "83005000",
                cidade: "São José dos Pinhais",
                uf: "PR",
                regiao: "Sul",
                prazoTexto: "2 a 3 dias úteis",
                freteBaseCentavos: 1000,
            },
        });
    });

    it("informa quando o CEP não é encontrado", async () => {
        mocks.consultarEnderecoNoViaCep.mockResolvedValue(null);

        const resultado = await consultarFretePorCep("99999-999");

        expect(resultado).toEqual({
            sucesso: false,
            codigo: "CEP_NAO_ENCONTRADO",
            erro: "CEP não encontrado. Verifique os números digitados.",
        });
    });

    it("retorna erro amigável quando o ViaCEP falha ou expira", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.consultarEnderecoNoViaCep.mockRejectedValue(new Error("timeout"));

        const resultado = await consultarFretePorCep("01001-000");

        expect(resultado).toEqual({
            sucesso: false,
            codigo: "INDISPONIVEL",
            erro: "Não foi possível consultar o CEP agora. Tente novamente em instantes.",
        });
        consoleError.mockRestore();
    });
});
