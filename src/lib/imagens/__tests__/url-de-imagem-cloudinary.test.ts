import { describe, expect, it } from "vitest";

import {
    gerarUrlImagemOpenGraph,
    urlDeImagemPertenceAoCloudinary,
} from "../url-de-imagem-cloudinary";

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

describe("gerarUrlImagemOpenGraph", () => {
    it("injeta transformação JPG 1200x630 sem corte em URLs do Cloudinary", () => {
        expect(
            gerarUrlImagemOpenGraph(
                "https://res.cloudinary.com/projeto/image/upload/v1/produto.webp"
            )
        ).toBe(
            "https://res.cloudinary.com/projeto/image/upload/f_jpg,q_auto:good,w_1200,h_630,c_pad,b_white/v1/produto.webp"
        );
    });

    it("não duplica a transformação se a URL já estiver no formato OpenGraph", () => {
        const urlJaFormatada =
            "https://res.cloudinary.com/projeto/image/upload/f_jpg,q_auto:good,w_1200,h_630,c_pad,b_white/v1/produto.webp";

        expect(gerarUrlImagemOpenGraph(urlJaFormatada)).toBe(urlJaFormatada);
    });

    it("mantém a URL original quando não pertence ao Cloudinary", () => {
        expect(gerarUrlImagemOpenGraph("https://exemplo.com/produto.png")).toBe(
            "https://exemplo.com/produto.png"
        );
    });
});
