import { expect, test } from "@playwright/test";

test.describe("Busca inteligente e filtros do catálogo", () => {
    test("sugere produtos na home, sincroniza busca na URL e ordena o catálogo", async ({
        page,
    }) => {
        await page.goto("/");

        // Captura uma palavra real do primeiro produto em destaque para testar a busca
        const primeiroTituloProduto = page
            .locator('main a[href^="/produto/"] h2')
            .first();
        await expect(primeiroTituloProduto).toBeVisible();
        const nomeProduto = (await primeiroTituloProduto.textContent())?.trim() ?? "";
        const palavraDeBusca = nomeProduto.split(/\s+/)[0] ?? "racao";

        const buscaHome = page.getByRole("searchbox", { name: "Buscar produtos na loja" });
        await buscaHome.fill(palavraDeBusca);

        await expect(
            page.getByRole("region", { name: "Sugestões de produtos" })
        ).toBeVisible();

        await page.getByRole("button", { name: "Buscar" }).click();
        await expect(page).toHaveURL(/\/produto\?busca=/);

        // No catálogo, valida ordenação e filtro de Ofertas
        const seletorOrdenacao = page.getByRole("combobox", { name: "Ordenar produtos" });
        await expect(seletorOrdenacao).toBeVisible();
        await seletorOrdenacao.selectOption("menor-preco");
        await expect(seletorOrdenacao).toHaveValue("menor-preco");

        // Busca sem resultados exibe estado vazio com botão de limpar filtros
        const buscaCatalogo = page.getByRole("searchbox", { name: "Buscar produtos" });
        await buscaCatalogo.fill("xyznonexistentpet999");
        await expect(page.getByText("Nenhum produto encontrado")).toBeVisible();

        await page.getByRole("button", { name: "Limpar filtros" }).click();
        await expect(page).toHaveURL(/\/produto$/);
        await expect(page.locator('main a[href^="/produto/"]').first()).toBeVisible();

        // Filtro de Ofertas atualiza a URL
        await page.getByRole("button", { name: "Botão da categoria Ofertas" }).click();
        await expect(page).toHaveURL(/\/produto\?categoria=ofertas/);
    });

    test("navega por categoria a partir da página inicial mantendo o filtro na URL", async ({
        page,
    }) => {
        await page.goto("/");

        const linkCategoria = page.locator('main a[href^="/produto?categoria="]').first();
        await expect(linkCategoria).toBeVisible();

        const hrefEsperado = await linkCategoria.getAttribute("href");
        expect(hrefEsperado).toMatch(/^\/produto\?categoria=[^&]+$/);

        await linkCategoria.click();
        await expect(page).toHaveURL(new RegExp(`${hrefEsperado!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
        await expect(page.getByRole("searchbox", { name: "Buscar produtos" })).toBeVisible();
        await expect(page.getByRole("combobox", { name: "Ordenar produtos" })).toBeVisible();
    });
});
