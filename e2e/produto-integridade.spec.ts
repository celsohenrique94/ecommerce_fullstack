import { expect, test } from "@playwright/test";

test.describe("Integridade da página de produto e responsividade", () => {
    test("exibe página 404 personalizada para slug de produto inexistente", async ({
        page,
    }) => {
        const resposta = await page.goto("/produto/produto-inexistente-teste-e2e-999");

        // Em rotas com Partial Prerendering (Suspense), o notFound() é transmitido por
        // streaming com a UI de 404 e <meta name="robots" content="noindex"> (sem erro 500)
        expect(resposta?.status()).toBeLessThan(500);
        await expect(page.getByText("Erro 404")).toBeVisible();
        await expect(
            page.getByRole("heading", { name: "Página não encontrada" })
        ).toBeVisible();
        await expect(
            page.locator('meta[name="robots"][content="noindex"]').first()
        ).toBeAttached();
    });

    test("renderiza metadados OpenGraph (WhatsApp), imagem íntegra e produtos relacionados", async ({
        page,
    }) => {
        await page.goto("/");

        const primeiroProduto = page.locator('main a[href^="/produto/"]').first();
        await expect(primeiroProduto).toBeVisible();
        await primeiroProduto.click();

        await expect(page).toHaveURL(/\/produto\/[^?]+/);
        const urlInicial = page.url();
        const tituloProduto = ((await page.locator("main h1").textContent()) ?? "").trim();
        expect(tituloProduto.length).toBeGreaterThan(0);

        // Metadados OpenGraph dinâmicos para compartilhamento no WhatsApp
        const ogTitle = await page
            .locator('meta[property="og:title"]')
            .first()
            .getAttribute("content");
        expect(ogTitle).toContain(tituloProduto);

        const ogImage = await page
            .locator('meta[property="og:image"]')
            .first()
            .getAttribute("content");
        expect(ogImage).toMatch(/^https?:\/\//);
        if (ogImage?.includes("res.cloudinary.com")) {
            expect(ogImage).toContain("f_jpg");
        }

        // Imagem principal do produto carregada corretamente
        const imagemPrincipal = page.locator("main img").first();
        await expect(imagemPrincipal).toBeVisible();
        const larguraNatural = await imagemPrincipal.evaluate(
            (img: HTMLImageElement) => img.naturalWidth
        );
        expect(larguraNatural).toBeGreaterThan(0);

        // Navegação para outro item na seção "Você também pode gostar"
        const secaoRelacionados = page.getByRole("region", {
            name: "Produtos relacionados",
        });
        await expect(secaoRelacionados).toBeVisible();
        await expect(
            secaoRelacionados.getByRole("heading", { name: "Você também pode gostar" })
        ).toBeVisible();

        const primeiroRelacionado = secaoRelacionados
            .locator('a[href^="/produto/"]')
            .first();
        await expect(primeiroRelacionado).toBeVisible();
        const tituloRelacionado = (
            (await primeiroRelacionado.locator("h2").textContent()) ?? ""
        ).trim();
        expect(tituloRelacionado.length).toBeGreaterThan(0);

        await primeiroRelacionado.click();

        await expect(page).not.toHaveURL(urlInicial);
        await expect(
            page.getByRole("heading", { level: 1, name: tituloRelacionado })
        ).toBeVisible();
    });

    test("mantém layout íntegro no mobile sem overflow horizontal nem erros de execução", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 });

        const errosDePagina: string[] = [];
        page.on("pageerror", (erro) => {
            errosDePagina.push(erro.message);
        });

        const verificarSemOverflowHorizontal = async () => {
            const { larguraScroll, larguraVisivel } = await page.evaluate(() => ({
                larguraScroll: document.documentElement.scrollWidth,
                larguraVisivel: document.documentElement.clientWidth,
            }));
            expect(larguraScroll).toBeLessThanOrEqual(larguraVisivel + 1);
        };

        await page.goto("/");
        await expect(
            page.getByRole("region", { name: "Banners promocionais" })
        ).toBeVisible();
        // No celular, deve aparecer apenas a mini-logo acima dos botões (sem duplicação)
        const logosVisiveisNoMobile = await page
            .locator('header a[aria-label="PetShop Store - Página inicial"]')
            .evaluateAll(
                (links) =>
                    links.filter((link) => {
                        const estilo = window.getComputedStyle(link);
                        const caixa = link.getBoundingClientRect();
                        return estilo.display !== "none" && caixa.width > 0 && caixa.height > 0;
                    }).length
            );
        expect(logosVisiveisNoMobile).toBe(1);

        // No celular, o menu hambúrguer abre com os links principais e fecha ao navegar
        const botaoMenuMobile = page.getByRole("button", { name: "Abrir menu" });
        await expect(botaoMenuMobile).toBeVisible();
        await botaoMenuMobile.click();

        const menuMobile = page.getByRole("navigation", { name: "Menu mobile" });
        await expect(menuMobile).toBeVisible();
        await expect(menuMobile.getByRole("link", { name: "Página Inicial" })).toBeVisible();
        await expect(menuMobile.getByRole("link", { name: "Produtos" })).toBeVisible();

        await page.getByRole("button", { name: "Fechar menu" }).click();
        await expect(menuMobile).toHaveCount(0);
        await verificarSemOverflowHorizontal();

        await page.goto("/produto");
        await expect(page.getByRole("searchbox", { name: "Buscar produtos" })).toBeVisible();
        await verificarSemOverflowHorizontal();

        await page.locator('main a[href^="/produto/"]').first().click();
        await expect(page.locator("main h1")).toBeVisible();
        await verificarSemOverflowHorizontal();

        const imagemMobile = page.locator("main img").first();
        await expect(imagemMobile).toBeVisible();
        const larguraNaturalMobile = await imagemMobile.evaluate(
            (img: HTMLImageElement) => img.naturalWidth
        );
        expect(larguraNaturalMobile).toBeGreaterThan(0);

        expect(errosDePagina).toEqual([]);
    });
});
