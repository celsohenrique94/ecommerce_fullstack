import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
    verifyWebhook: vi.fn(),
    prisma: {
        usuario: { upsert: vi.fn() },
    },
}));

vi.mock("@clerk/nextjs/webhooks", () => ({
    verifyWebhook: mocks.verifyWebhook,
}));

vi.mock("@/lib/prisma", () => ({
    prisma: mocks.prisma,
}));

import { POST } from "../route";

function criarRequisicaoDeWebhook() {
    return new NextRequest("http://localhost/api/webhook/clerk", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
    });
}

function criarUsuarioDoClerk(sobrescritas: Record<string, unknown> = {}) {
    return {
        id: "user_123",
        username: null,
        first_name: "Joao",
        last_name: "Silva",
        primary_email_address_id: "id_email_principal",
        email_addresses: [
            { id: "id_email_principal", email_address: "joao@example.com" },
        ],
        ...sobrescritas,
    };
}

describe("webhook do Clerk", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.prisma.usuario.upsert.mockResolvedValue({});
    });

    it("salva o usuário usando nome e e-mail principal", async () => {
        mocks.verifyWebhook.mockResolvedValue({
            type: "user.created",
            data: criarUsuarioDoClerk(),
        });

        const resposta = await POST(criarRequisicaoDeWebhook());

        expect(resposta.status).toBe(200);
        expect(mocks.prisma.usuario.upsert).toHaveBeenCalledWith({
            where: { clerk_id: "user_123" },
            update: { email: "joao@example.com", nome: "Joao Silva" },
            create: {
                clerk_id: "user_123",
                email: "joao@example.com",
                nome: "Joao Silva",
            },
        });
    });

    it("escolhe o e-mail principal mesmo quando há outros e-mails na lista", async () => {
        mocks.verifyWebhook.mockResolvedValue({
            type: "user.created",
            data: criarUsuarioDoClerk({
                primary_email_address_id: "id_email_principal",
                email_addresses: [
                    { id: "id_email_antigo", email_address: "antigo@example.com" },
                    { id: "id_email_principal", email_address: "principal@example.com" },
                ],
            }),
        });

        await POST(criarRequisicaoDeWebhook());

        expect(mocks.prisma.usuario.upsert).toHaveBeenCalledWith(
            expect.objectContaining({
                create: expect.objectContaining({ email: "principal@example.com" }),
            })
        );
    });

    it("cria usuário sem nome usando um nome padrão derivado do e-mail", async () => {
        mocks.verifyWebhook.mockResolvedValue({
            type: "user.created",
            data: criarUsuarioDoClerk({ first_name: null, last_name: null, username: null }),
        });

        const resposta = await POST(criarRequisicaoDeWebhook());

        expect(resposta.status).toBe(200);
        expect(mocks.prisma.usuario.upsert).toHaveBeenCalledWith({
            where: { clerk_id: "user_123" },
            update: { email: "joao@example.com" },
            create: {
                clerk_id: "user_123",
                email: "joao@example.com",
                nome: "joao",
            },
        });
    });

    it("atualiza o e-mail sem apagar o nome salvo quando o Clerk não envia nome", async () => {
        mocks.verifyWebhook.mockResolvedValue({
            type: "user.updated",
            data: criarUsuarioDoClerk({
                first_name: null,
                last_name: null,
                username: null,
                email_addresses: [
                    { id: "id_email_principal", email_address: "novo@example.com" },
                ],
            }),
        });

        await POST(criarRequisicaoDeWebhook());

        expect(mocks.prisma.usuario.upsert).toHaveBeenCalledWith({
            where: { clerk_id: "user_123" },
            update: { email: "novo@example.com" },
            create: {
                clerk_id: "user_123",
                email: "novo@example.com",
                nome: "novo",
            },
        });
    });

    it("não grava nada quando o usuário do Clerk não tem e-mail", async () => {
        mocks.verifyWebhook.mockResolvedValue({
            type: "user.created",
            data: criarUsuarioDoClerk({
                primary_email_address_id: null,
                email_addresses: [],
            }),
        });

        const resposta = await POST(criarRequisicaoDeWebhook());

        expect(resposta.status).toBe(200);
        expect(mocks.prisma.usuario.upsert).not.toHaveBeenCalled();
    });

    it("ignora eventos que não são de criação ou atualização de usuário", async () => {
        mocks.verifyWebhook.mockResolvedValue({
            type: "session.created",
            data: { id: "sessao_123" },
        });

        const resposta = await POST(criarRequisicaoDeWebhook());

        expect(resposta.status).toBe(200);
        expect(mocks.prisma.usuario.upsert).not.toHaveBeenCalled();
    });

    it("responde 400 quando a assinatura do webhook é inválida", async () => {
        mocks.verifyWebhook.mockRejectedValue(new Error("Assinatura inválida"));

        const resposta = await POST(criarRequisicaoDeWebhook());

        expect(resposta.status).toBe(400);
        expect(mocks.prisma.usuario.upsert).not.toHaveBeenCalled();
    });

    it("responde 500 quando o banco falha, para o Clerk reenviar o evento", async () => {
        mocks.verifyWebhook.mockResolvedValue({
            type: "user.created",
            data: criarUsuarioDoClerk(),
        });
        mocks.prisma.usuario.upsert.mockRejectedValue(new Error("banco indisponível"));
        vi.spyOn(console, "error").mockImplementation(() => {});

        const resposta = await POST(criarRequisicaoDeWebhook());

        expect(resposta.status).toBe(500);
    });

    it("normaliza o e-mail para minúsculas e ignora e-mail acima de 100 caracteres com status 200", async () => {
        mocks.verifyWebhook.mockResolvedValueOnce({
            type: "user.created",
            data: criarUsuarioDoClerk({
                email_addresses: [{ id: "email_1", email_address: "  Ana.Silva@Exemplo.COM  " }],
            }),
        });

        const respostaNormalizada = await POST(criarRequisicaoDeWebhook());
        expect(respostaNormalizada.status).toBe(200);
        expect(mocks.prisma.usuario.upsert).toHaveBeenCalledWith(
            expect.objectContaining({
                create: expect.objectContaining({ email: "ana.silva@exemplo.com" }),
            })
        );

        mocks.prisma.usuario.upsert.mockClear();
        const espiaoErro = vi.spyOn(console, "error").mockImplementation(() => {});
        const emailLongo = `${"a".repeat(95)}@exemplo.com`;
        mocks.verifyWebhook.mockResolvedValueOnce({
            type: "user.created",
            data: criarUsuarioDoClerk({
                email_addresses: [{ id: "email_1", email_address: emailLongo }],
            }),
        });

        const respostaIgnorada = await POST(criarRequisicaoDeWebhook());
        expect(respostaIgnorada.status).toBe(200);
        expect(mocks.prisma.usuario.upsert).not.toHaveBeenCalled();
        espiaoErro.mockRestore();
    });
});
