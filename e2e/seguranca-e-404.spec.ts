import { expect, test } from "@playwright/test";

test.describe("Proteção de rotas e página 404", () => {
    test("redireciona visitante sem login ao tentar acessar rotas administrativas e privadas", async ({
        page,
    }) => {
        await page.goto("/admin");
        await expect(page).toHaveURL(/\/$/);

        await page.goto("/admin/pedidos");
        await expect(page).toHaveURL(/\/$/);

        await page.goto("/meus-pedidos");
        await expect(page).toHaveURL(/\/login/);
    });

    test("exibe a página 404 personalizada para rotas inexistentes", async ({ page }) => {
        const resposta = await page.goto("/pagina-inexistente-teste-e2e");

        expect(resposta?.status()).toBe(404);
        await expect(page.getByText("Erro 404")).toBeVisible();
        await expect(
            page.getByRole("heading", { name: "Página não encontrada" })
        ).toBeVisible();

        await page.getByRole("link", { name: "Ir para a página inicial" }).click();
        await expect(page).toHaveURL(/\/$/);
    });
});
