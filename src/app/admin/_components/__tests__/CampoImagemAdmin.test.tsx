import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    fetch: vi.fn(),
}));

vi.mock("next/image", () => ({
    default: ({ src, alt }: { src: string; alt: string }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} />
    ),
}));

import { CLASSES_CAMPO_PADRAO } from "../classes-campo-formulario";
import { CampoImagemAdmin } from "../CampoImagemAdmin";

describe("CampoImagemAdmin", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.stubGlobal("fetch", mocks.fetch);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        cleanup();
    });

    it("permite colar URL manualmente e exibe prévia somente para URL válida do Cloudinary", () => {
        const aoAlterar = vi.fn();
        const { rerender } = render(
            <CampoImagemAdmin
                id="url_imagem"
                label="URL da imagem"
                classes={CLASSES_CAMPO_PADRAO}
                value=""
                onChange={aoAlterar}
            />
        );

        const campoUrl = screen.getByLabelText("URL da imagem");
        fireEvent.change(campoUrl, {
            target: { value: "https://res.cloudinary.com/demo/image/upload/racao.png" },
        });
        expect(aoAlterar).toHaveBeenCalledWith(
            "https://res.cloudinary.com/demo/image/upload/racao.png"
        );
        expect(screen.queryByAltText("Prévia de URL da imagem")).not.toBeInTheDocument();

        rerender(
            <CampoImagemAdmin
                id="url_imagem"
                label="URL da imagem"
                classes={CLASSES_CAMPO_PADRAO}
                value="https://res.cloudinary.com/demo/image/upload/racao.png"
                onChange={aoAlterar}
            />
        );

        expect(screen.getByAltText("Prévia de URL da imagem")).toHaveAttribute(
            "src",
            "https://res.cloudinary.com/demo/image/upload/racao.png"
        );
    });

    it("envia arquivo válido para /api/admin/upload-imagem e preenche a URL retornada", async () => {
        const aoAlterar = vi.fn();
        const urlRetornada = "https://res.cloudinary.com/demo/image/upload/nova-foto.webp";
        mocks.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ url: urlRetornada }),
        });

        render(
            <CampoImagemAdmin
                id="url_imagem"
                label="URL da imagem"
                classes={CLASSES_CAMPO_PADRAO}
                value=""
                onChange={aoAlterar}
            />
        );

        const inputArquivo = screen.getByLabelText("Selecionar arquivo para URL da imagem");
        const arquivo = new File(["imagem"], "produto.webp", { type: "image/webp" });

        fireEvent.change(inputArquivo, { target: { files: [arquivo] } });

        await waitFor(() => {
            expect(aoAlterar).toHaveBeenCalledWith(urlRetornada);
        });
        expect(mocks.fetch).toHaveBeenCalledWith(
            "/api/admin/upload-imagem",
            expect.objectContaining({ method: "POST" })
        );
    });

    it("barra formato inválido no cliente sem chamar a API", () => {
        const aoAlterar = vi.fn();

        render(
            <CampoImagemAdmin
                id="url_imagem"
                label="URL da imagem"
                classes={CLASSES_CAMPO_PADRAO}
                value=""
                onChange={aoAlterar}
            />
        );

        const inputArquivo = screen.getByLabelText("Selecionar arquivo para URL da imagem");
        const arquivoInvalido = new File(["texto"], "nota.txt", { type: "text/plain" });

        fireEvent.change(inputArquivo, { target: { files: [arquivoInvalido] } });

        expect(
            screen.getByText("Formato inválido. Envie uma imagem JPG, PNG ou WebP.")
        ).toBeInTheDocument();
        expect(mocks.fetch).not.toHaveBeenCalled();
        expect(aoAlterar).not.toHaveBeenCalled();
    });

    it("exibe erro amigável quando o upload falha no servidor", async () => {
        const aoAlterar = vi.fn();
        mocks.fetch.mockResolvedValue({
            ok: false,
            json: async () => ({ erro: "Falha no Cloudinary" }),
        });

        render(
            <CampoImagemAdmin
                id="url_imagem"
                label="URL da imagem"
                classes={CLASSES_CAMPO_PADRAO}
                value=""
                onChange={aoAlterar}
            />
        );

        const inputArquivo = screen.getByLabelText("Selecionar arquivo para URL da imagem");
        const arquivo = new File(["imagem"], "produto.png", { type: "image/png" });

        fireEvent.change(inputArquivo, { target: { files: [arquivo] } });

        expect(await screen.findByText("Falha no Cloudinary")).toBeInTheDocument();
        expect(aoAlterar).not.toHaveBeenCalled();
    });
});
