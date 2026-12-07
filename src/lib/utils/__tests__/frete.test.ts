import { describe, expect, it } from "vitest";

import {
    VALOR_MINIMO_FRETE_GRATIS_CENTAVOS,
    calcularFreteEmCentavos,
    calcularValorRestanteParaFreteGratis,
    cepEhValido,
    formatarCep,
    limparCep,
    obterDadosFretePorUf,
} from "../frete";

describe("utilitários de frete", () => {
    it("limpa, valida e formata CEPs corretamente", () => {
        expect(limparCep("83005-000")).toBe("83005000");
        expect(limparCep("83005000999")).toBe("83005000");
        expect(cepEhValido("83005-000")).toBe(true);
        expect(cepEhValido("8300500")).toBe(false);
        expect(cepEhValido("830050001")).toBe(false);
        expect(formatarCep("83005")).toBe("83005");
        expect(formatarCep("83005000")).toBe("83005-000");
    });

    it.each([
        ["PR", "Sul", 1000],
        ["SP", "Sudeste", 1500],
        ["DF", "Centro-Oeste", 2000],
        ["BA", "Nordeste", 2500],
        ["AM", "Norte", 3000],
    ])("retorna região e valor corretos para UF %s", (uf, regiaoEsperada, valorEsperado) => {
        const dados = obterDadosFretePorUf(uf);

        expect(dados).toEqual(
            expect.objectContaining({
                regiao: regiaoEsperada,
                valorCentavos: valorEsperado,
                prazoTexto: expect.stringContaining("dias úteis"),
            })
        );
    });

    it("retorna null para UF desconhecida", () => {
        expect(obterDadosFretePorUf("XX")).toBeNull();
    });

    it("aplica frete grátis a partir de R$ 200,00 no subtotal", () => {
        expect(calcularFreteEmCentavos(19_999, 2500)).toBe(2500);
        expect(calcularFreteEmCentavos(VALOR_MINIMO_FRETE_GRATIS_CENTAVOS, 2500)).toBe(0);
        expect(calcularFreteEmCentavos(35_000, 3000)).toBe(0);
    });

    it("calcula quanto falta para atingir frete grátis", () => {
        expect(calcularValorRestanteParaFreteGratis(12_000)).toBe(8_000);
        expect(calcularValorRestanteParaFreteGratis(20_000)).toBe(0);
        expect(calcularValorRestanteParaFreteGratis(25_000)).toBe(0);
    });
});
