import { expect, test } from "@playwright/test";

test.describe("Jornada principal de compra", () => {
    test("navega da home ao produto, adiciona ao carrinho e calcula frete no checkout", async ({
        page,
    }) => {
        await page.goto("/");

        await expect(
            page.getByRole("region", { name: "Banners promocionais" })
        ).toBeVisible();
        await expect(
            page.getByRole("heading", { name: "Produtos por Categoria" })
        ).toBeVisible();

        // Abre o primeiro produto disponível para conferir a página de detalhe
        const primeiroLinkProduto = page.locator('main a[href^="/produto/"]').first();
        await expect(primeiroLinkProduto).toBeVisible();
        await primeiroLinkProduto.click();

        await expect(page).toHaveURL(/\/produto\/[^?]+/);
        await expect(page.locator("main h1")).toBeVisible();
        await expect(
            page.getByRole("heading", { name: "Descrição do produto" })
        ).toBeVisible();

        // Vai ao catálogo e adiciona o primeiro produto em estoque ao carrinho
        await page.goto("/produto");

        const botaoAdicionarDisponivel = page
            .getByRole("button", { name: /Adicionar ao carrinho/i })
            .first();
        await expect(botaoAdicionarDisponivel).toBeVisible();
        await botaoAdicionarDisponivel.click();

        await expect(page.getByTestId("contador-carrinho")).toHaveText("1");

        // Abre o carrinho pelo cabeçalho, valida o item, calcula o frete via ViaCEP e testa cupom inválido
        await page.locator("header").getByRole("link", { name: /Carrinho/i }).click();
        await expect(page).toHaveURL(/\/carrinho/);
        await expect(page.getByText("Meu carrinho")).toBeVisible();

        await page.getByLabel("Calcular frete").fill("01001000");
        await page.getByRole("button", { name: "Calcular" }).click();

        await expect(page.getByText("São Paulo - SP (Sudeste)")).toBeVisible({
            timeout: 15_000,
        });

        await page.getByLabel("Cupom de desconto").fill("CUPOMINEXISTENTE99");
        await page.getByRole("button", { name: "Aplicar" }).click();
        await expect(page.locator("main").getByRole("alert")).toContainText(/inválido|inativo/i);
    });
});
