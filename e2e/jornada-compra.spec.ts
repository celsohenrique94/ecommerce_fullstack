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

    test("persiste carrinho após reload, valida CEP inválido, exige login no checkout e limpa o carrinho", async ({
        page,
    }) => {
        await page.goto("/produto");

        // Localiza o card de um produto com estoque disponível e abre sua página de detalhe
        const cardDisponivel = page
            .locator('main a[href^="/produto/"]')
            .locator("..")
            .filter({
                has: page.getByRole("button", { name: /Adicionar ao carrinho/i }),
            })
            .first();

        await expect(cardDisponivel).toBeVisible();
        await cardDisponivel.locator('a[href^="/produto/"]').click();

        await expect(page).toHaveURL(/\/produto\/[^?]+/);
        const nomeProduto = ((await page.locator("main h1").textContent()) ?? "").trim();
        expect(nomeProduto.length).toBeGreaterThan(0);

        // Fluxo "Comprar agora" adiciona ao carrinho e leva direto para /carrinho
        await page.getByRole("button", { name: /Comprar agora/i }).click();
        await expect(page).toHaveURL(/\/carrinho/);
        await expect(page.getByText("Meu carrinho")).toBeVisible();
        await expect(page.getByTestId("contador-carrinho")).toHaveText("1");

        // Recarregar a página (F5) precisa manter o item e o contador sem erro de hidratação
        await page.reload();
        await expect(page.getByText("Meu carrinho")).toBeVisible();
        await expect(page.getByText(nomeProduto)).toBeVisible();
        await expect(page.getByTestId("contador-carrinho")).toHaveText("1");

        // Sem CEP informado, o checkout deve permanecer bloqueado
        await expect(
            page.getByRole("button", { name: /Informe o CEP para finalizar/i })
        ).toBeDisabled();

        // CEP inexistente retorna alerta amigável sem travar o formulário
        await page.getByLabel("Calcular frete").fill("00000000");
        await page.getByRole("button", { name: "Calcular" }).click();
        await expect(page.locator("main").getByRole("alert")).toContainText(
            /CEP não encontrado|CEP inválido/i,
            { timeout: 15_000 }
        );

        // Com CEP válido, tentar finalizar deslogado precisa barrar pedindo login
        await page.getByLabel("Calcular frete").fill("01001000");
        await page.getByRole("button", { name: "Calcular" }).click();
        await expect(page.getByText("São Paulo - SP (Sudeste)")).toBeVisible({
            timeout: 15_000,
        });

        const botaoFinalizar = page.getByRole("button", { name: /Finalizar Pedido/i });
        await expect(botaoFinalizar).toBeEnabled();
        await botaoFinalizar.click();
        await expect(page.locator("main").getByRole("alert")).toContainText(
            "Faça login para finalizar o pedido.",
            { timeout: 15_000 }
        );

        // Aumentar/diminuir quantidade (quando houver estoque) e remover item até zerar o carrinho
        await page
            .getByRole("button", { name: `Aumentar quantidade de ${nomeProduto}` })
            .click();
        await page
            .getByRole("button", { name: `Diminuir quantidade de ${nomeProduto}` })
            .click();

        await page
            .getByRole("button", { name: `Remover ${nomeProduto} do carrinho` })
            .click();

        await expect(page.getByText("Seu carrinho está vazio")).toBeVisible();
        await expect(page.getByRole("button", { name: /Carrinho vazio/i })).toBeDisabled();
        await expect(page.getByTestId("contador-carrinho")).toHaveCount(0);
    });
});
