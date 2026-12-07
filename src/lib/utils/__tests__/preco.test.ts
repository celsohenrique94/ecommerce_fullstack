import { describe, expect, it } from "vitest";

import {
    calcularPrecoComDesconto,
    descontoPercentualEhValido,
    temDesconto,
} from "../preco";

describe("calcularPrecoComDesconto", () => {
    it("retorna o preço original intacto quando o desconto é zero", () => {
        expect(calcularPrecoComDesconto(10000, 0)).toBe(10000);
        expect(calcularPrecoComDesconto(20302, 0)).toBe(20302);
    });

    it("ajusta valores terminando em ,00 para o ,99 imediatamente abaixo", () => {
        // 5000 com 20% = 4000 (R$ 40,00) -> 3999 (R$ 39,99)
        expect(calcularPrecoComDesconto(5000, 20)).toBe(3999);
        // 10000 com 20% = 8000 (R$ 80,00) -> 7999 (R$ 79,99)
        expect(calcularPrecoComDesconto(10000, 20)).toBe(7999);
        // 10000 com 65% = 3500 (R$ 35,00) -> 3499 (R$ 34,99)
        expect(calcularPrecoComDesconto(10000, 65)).toBe(3499);
    });

    it("arredonda para o ,99 do real anterior quando termina entre ,01 e ,98", () => {
        // 40604 com 50% = 20302 (R$ 203,02) -> 20299 (R$ 202,99)
        expect(calcularPrecoComDesconto(40604, 50)).toBe(20299);
        // 48100 com 50% = 24050 (R$ 240,50) -> 23999 (R$ 239,99)
        expect(calcularPrecoComDesconto(48100, 50)).toBe(23999);
        // 48196 com 50% = 24098 (R$ 240,98) -> 23999 (R$ 239,99)
        expect(calcularPrecoComDesconto(48196, 50)).toBe(23999);
    });

    it("mantém o valor quando o resultado com desconto já termina em ,99", () => {
        // 48198 com 50% = 24099 (R$ 240,99) -> 24099
        expect(calcularPrecoComDesconto(48198, 50)).toBe(24099);
        // 1999 com 15% = floor(1699.15) = 1699 (R$ 16,99) -> 1699
        expect(calcularPrecoComDesconto(1999, 15)).toBe(1699);
        // 9300 com 57% = 3999 exato (evita erro de ponto flutuante de 1 - 57/100)
        expect(calcularPrecoComDesconto(9300, 57)).toBe(3999);
    });

    it("arredonda frações de centavo para baixo antes de aplicar o final ,99", () => {
        // 4554 com 10% = 4098.6 -> floor = 4098 -> 3999 (R$ 39,99)
        expect(calcularPrecoComDesconto(4554, 10)).toBe(3999);
    });

    it("não aplica ajuste para ,99 quando o valor com desconto fica abaixo de R$ 1,00", () => {
        // 100 com 20% = 80 centavos -> mantém 80
        expect(calcularPrecoComDesconto(100, 20)).toBe(80);
        // 200 com 50% = 100 centavos (R$ 1,00) -> 99 centavos (R$ 0,99)
        expect(calcularPrecoComDesconto(200, 50)).toBe(99);
    });

    it("limita o desconto ao intervalo de 0 a 65 por segurança", () => {
        expect(calcularPrecoComDesconto(10000, -10)).toBe(10000);
        expect(calcularPrecoComDesconto(10000, 80)).toBe(3499);
    });
});

describe("temDesconto", () => {
    it("retorna false quando o desconto é zero ou menor", () => {
        expect(temDesconto(0)).toBe(false);
        expect(temDesconto(-5)).toBe(false);
    });

    it("retorna true quando o desconto é maior que zero", () => {
        expect(temDesconto(1)).toBe(true);
        expect(temDesconto(65)).toBe(true);
    });
});

describe("descontoPercentualEhValido", () => {
    it("aceita inteiros entre 0 e 65", () => {
        expect(descontoPercentualEhValido(0)).toBe(true);
        expect(descontoPercentualEhValido(25)).toBe(true);
        expect(descontoPercentualEhValido(65)).toBe(true);
    });

    it("rejeita valores negativos, acima de 65, decimais e NaN", () => {
        expect(descontoPercentualEhValido(-1)).toBe(false);
        expect(descontoPercentualEhValido(66)).toBe(false);
        expect(descontoPercentualEhValido(10.5)).toBe(false);
        expect(descontoPercentualEhValido(Number.NaN)).toBe(false);
    });
});
