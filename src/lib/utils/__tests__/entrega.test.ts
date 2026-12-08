import { describe, expect, it } from "vitest";

import {
    INFORMACOES_STATUS_ENTREGA,
    obterRotuloStatusEntrega,
    STATUS_ENTREGA_VALIDOS,
    validarStatusEntrega,
} from "../entrega";

describe("utils de entrega", () => {
    it("valida corretamente todos os status permitidos e recusa valores inválidos", () => {
        for (const status of STATUS_ENTREGA_VALIDOS) {
            expect(validarStatusEntrega(status)).toBe(true);
            expect(INFORMACOES_STATUS_ENTREGA[status].rotulo).toBeTruthy();
        }

        expect(validarStatusEntrega("INVALIDO")).toBe(false);
        expect(validarStatusEntrega("")).toBe(false);
        expect(validarStatusEntrega(null)).toBe(false);
        expect(validarStatusEntrega(123)).toBe(false);
    });

    it("retorna o rótulo legível em português para status conhecidos", () => {
        expect(obterRotuloStatusEntrega("AGUARDANDO_ENVIO")).toBe("Aguardando envio");
        expect(obterRotuloStatusEntrega("EM_SEPARACAO")).toBe("Em separação");
        expect(obterRotuloStatusEntrega("ENVIADO")).toBe("Enviado");
        expect(obterRotuloStatusEntrega("ENTREGUE")).toBe("Entregue");
        expect(obterRotuloStatusEntrega("OUTRO")).toBe("OUTRO");
    });
});
