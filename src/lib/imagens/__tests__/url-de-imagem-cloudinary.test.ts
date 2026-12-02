import { describe, expect, it } from "vitest";

import { urlDeImagemPertenceAoCloudinary } from "../url-de-imagem-cloudinary";

describe("urlDeImagemPertenceAoCloudinary", () => {
    it("aceita uma imagem https do Cloudinary", () => {
        expect(
            urlDeImagemPertenceAoCloudinary(
                "https://res.cloudinary.com/projeto/image/upload/v1/produto.webp"
            )
        ).toBe(true);
    });

    it("aceita URL do Cloudinary com parâmetros de transformação", () => {
        expect(
            urlDeImagemPertenceAoCloudinary(
                "https://res.cloudinary.com/projeto/image/upload/w_500,h_500/produto.webp?v=2"
            )
        ).toBe(true);
    });

    it("recusa URL http mesmo sendo do Cloudinary", () => {
        expect(
            urlDeImagemPertenceAoCloudinary(
                "http://res.cloudinary.com/projeto/image/upload/produto.webp"
            )
        ).toBe(false);
    });

    it("recusa domínio diferente do Cloudinary", () => {
        expect(
            urlDeImagemPertenceAoCloudinary("https://exemplo.com/produto.webp")
        ).toBe(false);
    });

    it("recusa domínio parecido que apenas contém o nome do Cloudinary", () => {
        expect(
            urlDeImagemPertenceAoCloudinary(
                "https://res.cloudinary.com.exemplo.com/produto.webp"
            )
        ).toBe(false);
    });

    it("recusa subdomínio do Cloudinary não configurado no next/image", () => {
        expect(
            urlDeImagemPertenceAoCloudinary(
                "https://cdn.res.cloudinary.com/produto.webp"
            )
        ).toBe(false);
    });

    it("recusa texto que não é uma URL", () => {
        expect(urlDeImagemPertenceAoCloudinary("nao-e-uma-url")).toBe(false);
        expect(urlDeImagemPertenceAoCloudinary("")).toBe(false);
    });
});
