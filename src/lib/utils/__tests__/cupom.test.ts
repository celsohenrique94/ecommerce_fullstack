import { describe, expect, it } from "vitest";

import {
    calcularDescontoCupomEmCentavos,
    codigoCupomEhValido,
    converterDataFimDoDiaSaoPaulo,
    cupomEstaExpirado,
    descontoCupomEhValido,
    formatarDataParaInputDate,
    normalizarCodigoCupom,
    valorMinimoCupomEhValido,
} from "../cupom";

describe("utilitários de cupom", () => {
    it("normaliza e valida códigos de cupom", () => {
        expect(normalizarCodigoCupom("  bemvindo10  ")).toBe("BEMVINDO10");
        expect(codigoCupomEhValido("PET-15_OK")).toBe(true);
        expect(codigoCupomEhValido("AB")).toBe(false);
        expect(codigoCupomEhValido("COM ESPACO")).toBe(false);
        expect(codigoCupomEhValido("CUPOM@10")).toBe(false);
    });

    it("valida desconto percentual inteiro de 1 a 20", () => {
        expect(descontoCupomEhValido(1)).toBe(true);
        expect(descontoCupomEhValido(20)).toBe(true);
        expect(descontoCupomEhValido(0)).toBe(false);
        expect(descontoCupomEhValido(21)).toBe(false);
        expect(descontoCupomEhValido(10.5)).toBe(false);
    });

    it("valida valor mínimo em centavos inteiro >= 0", () => {
        expect(valorMinimoCupomEhValido(0)).toBe(true);
        expect(valorMinimoCupomEhValido(10000)).toBe(true);
        expect(valorMinimoCupomEhValido(-1)).toBe(false);
        expect(valorMinimoCupomEhValido(10.5)).toBe(false);
    });

    it("converte data YYYY-MM-DD para fim do dia em São Paulo e rejeita datas inválidas", () => {
        const data = converterDataFimDoDiaSaoPaulo("2026-12-31");
        expect(data?.toISOString()).toBe("2027-01-01T02:59:59.999Z");
        expect(formatarDataParaInputDate(data)).toBe("2026-12-31");

        expect(converterDataFimDoDiaSaoPaulo("2026-02-31")).toBeNull();
        expect(converterDataFimDoDiaSaoPaulo("31/12/2026")).toBeNull();
    });

    it("detecta corretamente se o cupom expirou", () => {
        const agora = new Date("2026-12-08T15:00:00.000Z");

        expect(cupomEstaExpirado(null, agora)).toBe(false);
        expect(cupomEstaExpirado(new Date("2026-12-08T14:59:59.000Z"), agora)).toBe(true);
        expect(cupomEstaExpirado(new Date("2026-12-08T15:00:01.000Z"), agora)).toBe(false);
    });

    it("calcula desconto em centavos sobre o subtotal arredondando para baixo sem regra ,99", () => {
        expect(calcularDescontoCupomEmCentavos(10000, 10)).toBe(1000);
        expect(calcularDescontoCupomEmCentavos(19999, 15)).toBe(2999);
        expect(calcularDescontoCupomEmCentavos(21098, 20)).toBe(4219);
        expect(calcularDescontoCupomEmCentavos(0, 10)).toBe(0);
        expect(calcularDescontoCupomEmCentavos(10000, 25)).toBe(0);
    });
});
