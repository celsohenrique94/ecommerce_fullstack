import { afterEach, describe, expect, it, vi } from "vitest";

import { requisicaoEstaPermitida } from "../limite-de-requisicoes";

describe("limite de requisições do chat", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it("permite até 20 requisições por minuto para o mesmo IP", () => {
        for (let contagem = 0; contagem < 20; contagem++) {
            expect(requisicaoEstaPermitida("ip-permitido")).toBe(true);
        }

        expect(requisicaoEstaPermitida("ip-permitido")).toBe(false);
    });

    it("libera o IP novamente depois da janela de um minuto", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-01-01T12:00:00.000Z"));

        for (let contagem = 0; contagem < 20; contagem++) {
            requisicaoEstaPermitida("ip-da-janela");
        }
        expect(requisicaoEstaPermitida("ip-da-janela")).toBe(false);

        vi.setSystemTime(new Date("2026-01-01T12:01:00.000Z"));

        expect(requisicaoEstaPermitida("ip-da-janela")).toBe(true);
    });

    it("trata cada IP separadamente", () => {
        for (let contagem = 0; contagem < 20; contagem++) {
            requisicaoEstaPermitida("ip-a");
        }
        expect(requisicaoEstaPermitida("ip-a")).toBe(false);

        expect(requisicaoEstaPermitida("ip-b")).toBe(true);
    });

    it("mantém o funcionamento sob grande volume de IPs distintos sem travar", () => {
        for (let indice = 0; indice < 1100; indice++) {
            expect(requisicaoEstaPermitida(`ip-lote-${indice}`)).toBe(true);
        }

        for (let contagem = 1; contagem < 20; contagem++) {
            expect(requisicaoEstaPermitida("ip-lote-1099")).toBe(true);
        }
        expect(requisicaoEstaPermitida("ip-lote-1099")).toBe(false);
    });
});
