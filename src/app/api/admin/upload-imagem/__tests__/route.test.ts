// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    usuarioPossuiPermissaoDeAdmin: vi.fn(),
    fetch: vi.fn(),
}));

vi.mock("@/lib/acoes/verificar-admin", () => ({
    usuarioPossuiPermissaoDeAdmin: mocks.usuarioPossuiPermissaoDeAdmin,
}));

import { gerarAssinaturaCloudinary } from "@/lib/imagens/upload-cloudinary";

import { POST } from "../route";

function criarRequisicaoComArquivo(arquivo?: File, pasta?: string) {
    const formData = new FormData();
    if (arquivo) {
        formData.append("arquivo", arquivo);
    }
    if (pasta !== undefined) {
        formData.append("pasta", pasta);
    }

    return new Request("http://localhost/api/admin/upload-imagem", {
        method: "POST",
        body: formData,
    });
}

describe("POST /api/admin/upload-imagem", () => {
    const envOriginal = {
        CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
        CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
        CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    };

    beforeEach(() => {
        vi.resetAllMocks();
        vi.stubGlobal("fetch", mocks.fetch);
        mocks.usuarioPossuiPermissaoDeAdmin.mockResolvedValue(true);
        process.env.CLOUDINARY_CLOUD_NAME = "demo";
        process.env.CLOUDINARY_API_KEY = "chave_teste";
        process.env.CLOUDINARY_API_SECRET = "segredo_teste";
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        process.env.CLOUDINARY_CLOUD_NAME = envOriginal.CLOUDINARY_CLOUD_NAME;
        process.env.CLOUDINARY_API_KEY = envOriginal.CLOUDINARY_API_KEY;
        process.env.CLOUDINARY_API_SECRET = envOriginal.CLOUDINARY_API_SECRET;
    });

    it("nega acesso quando o usuário não é administrador", async () => {
        mocks.usuarioPossuiPermissaoDeAdmin.mockResolvedValue(false);

        const arquivo = new File(["abc"], "foto.png", { type: "image/png" });
        const resposta = await POST(criarRequisicaoComArquivo(arquivo));

        expect(resposta.status).toBe(403);
        expect(mocks.fetch).not.toHaveBeenCalled();
    });

    it("recusa arquivo com formato não permitido", async () => {
        const arquivo = new File(["pdf"], "doc.pdf", { type: "application/pdf" });
        const resposta = await POST(criarRequisicaoComArquivo(arquivo));

        expect(resposta.status).toBe(400);
        expect(await resposta.json()).toEqual({
            erro: "Formato inválido. Envie uma imagem JPG, PNG ou WebP.",
        });
        expect(mocks.fetch).not.toHaveBeenCalled();
    });

    it("recusa arquivo maior que 5 MB", async () => {
        const conteudoGrande = new Uint8Array(5 * 1024 * 1024 + 1);
        const arquivo = new File([conteudoGrande], "gigante.jpg", { type: "image/jpeg" });

        const resposta = await POST(criarRequisicaoComArquivo(arquivo));

        expect(resposta.status).toBe(400);
        expect(await resposta.json()).toEqual({
            erro: "A imagem deve ter no máximo 5 MB.",
        });
        expect(mocks.fetch).not.toHaveBeenCalled();
    });

    it("retorna 503 amigável quando as credenciais do Cloudinary não estão configuradas", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => { });
        delete process.env.CLOUDINARY_API_SECRET;

        const arquivo = new File(["img"], "foto.webp", { type: "image/webp" });
        const resposta = await POST(criarRequisicaoComArquivo(arquivo));

        expect(resposta.status).toBe(503);
        expect(mocks.fetch).not.toHaveBeenCalled();
        consoleError.mockRestore();
    });

    it("envia a imagem assinada para o Cloudinary e retorna a URL segura", async () => {
        const urlRetornada = "https://res.cloudinary.com/demo/image/upload/v1/foto.webp";
        mocks.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ secure_url: urlRetornada }),
        });

        const arquivo = new File(["conteudo"], "foto.webp", { type: "image/webp" });
        const resposta = await POST(criarRequisicaoComArquivo(arquivo));

        expect(resposta.status).toBe(200);
        expect(await resposta.json()).toEqual({ url: urlRetornada });
        expect(mocks.fetch).toHaveBeenCalledWith(
            "https://api.cloudinary.com/v1_1/demo/image/upload",
            expect.objectContaining({ method: "POST" })
        );

        const chamada = mocks.fetch.mock.calls[0][1] as { body: FormData };
        const timestampEnviado = Number(chamada.body.get("timestamp"));
        expect(chamada.body.get("api_key")).toBe("chave_teste");
        expect(chamada.body.get("folder")).toBeNull();
        expect(chamada.body.get("signature")).toBe(
            gerarAssinaturaCloudinary(timestampEnviado, "segredo_teste")
        );
    });

    it("envia a imagem para a pasta categorias com assinatura válida quando informada", async () => {
        const urlRetornada =
            "https://res.cloudinary.com/demo/image/upload/v1/categorias/racoes.jpg";
        mocks.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ secure_url: urlRetornada }),
        });

        const arquivo = new File(["conteudo"], "racoes.jpg", { type: "image/jpeg" });
        const resposta = await POST(criarRequisicaoComArquivo(arquivo, "categorias"));

        expect(resposta.status).toBe(200);
        expect(await resposta.json()).toEqual({ url: urlRetornada });

        const chamada = mocks.fetch.mock.calls[0][1] as { body: FormData };
        const timestampEnviado = Number(chamada.body.get("timestamp"));
        expect(chamada.body.get("folder")).toBe("categorias");
        expect(chamada.body.get("signature")).toBe(
            gerarAssinaturaCloudinary(timestampEnviado, "segredo_teste", "categorias")
        );
    });

    it("envia a imagem para a pasta produtos com assinatura válida quando informada", async () => {
        const urlRetornada =
            "https://res.cloudinary.com/demo/image/upload/v1/produtos/racao.jpg";
        mocks.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ secure_url: urlRetornada }),
        });

        const arquivo = new File(["conteudo"], "racao.jpg", { type: "image/jpeg" });
        const resposta = await POST(criarRequisicaoComArquivo(arquivo, "produtos"));

        expect(resposta.status).toBe(200);
        expect(await resposta.json()).toEqual({ url: urlRetornada });

        const chamada = mocks.fetch.mock.calls[0][1] as { body: FormData };
        const timestampEnviado = Number(chamada.body.get("timestamp"));
        expect(chamada.body.get("folder")).toBe("produtos");
        expect(chamada.body.get("signature")).toBe(
            gerarAssinaturaCloudinary(timestampEnviado, "segredo_teste", "produtos")
        );
    });

    it("recusa pasta de destino fora da lista permitida", async () => {
        const arquivo = new File(["conteudo"], "foto.png", { type: "image/png" });
        const resposta = await POST(criarRequisicaoComArquivo(arquivo, "../outra-pasta"));

        expect(resposta.status).toBe(400);
        expect(await resposta.json()).toEqual({ erro: "Pasta de destino inválida." });
        expect(mocks.fetch).not.toHaveBeenCalled();
    });

    it("retorna 502 amigável quando o Cloudinary falha", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => { });
        mocks.fetch.mockResolvedValue({ ok: false, status: 500 });

        const arquivo = new File(["conteudo"], "foto.png", { type: "image/png" });
        const resposta = await POST(criarRequisicaoComArquivo(arquivo));

        expect(resposta.status).toBe(502);
        expect(consoleError).toHaveBeenCalled();
        consoleError.mockRestore();
    });
});
