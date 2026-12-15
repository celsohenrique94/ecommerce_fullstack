import { describe, expect, it } from "vitest";

import { formatarData, formatarValor, mascararNome } from "../formatar";

function normalizarEspacos(texto: string): string {
    return texto.replace(/\u00A0/g, " ");
}

describe("formatarValor", () => {
    it("formata valores em reais no padrão brasileiro", () => {
        expect(normalizarEspacos(formatarValor(1234.5))).toBe("R$ 1.234,50");
    });

    it("formata zero como moeda", () => {
        expect(normalizarEspacos(formatarValor(0))).toBe("R$ 0,00");
    });
});

describe("formatarData", () => {
    it("formata a data em português", () => {
        const data = new Date("2026-01-01T12:00:00.000Z");

        expect(formatarData(data)).toBe("1 de janeiro de 2026");
    });

    it("usa o fuso de São Paulo ao calcular o dia", () => {
        const data = new Date("2026-01-01T02:00:00.000Z");

        expect(formatarData(data)).toBe("31 de dezembro de 2025");
    });
});

describe("mascararNome", () => {
    it.each([
        ["Maria Silva", "M**** S****"],
        ["Ana", "A****"],
        ["João da Silva Souza", "J**** S****"],
        ["  Érica   Lima ", "É**** L****"],
    ])("mascara %j como %j", (nomeCompleto, nomeMascarado) => {
        expect(mascararNome(nomeCompleto)).toBe(nomeMascarado);
    });
});
