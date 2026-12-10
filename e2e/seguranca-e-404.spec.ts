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

        await page.goto("/favoritos");
        await expect(page).toHaveURL(/\/login/);

        // Tela de login usa layout neutro (sem menu da loja nem rodapé, com logo clicável)
        await expect(page.locator("header")).toHaveCount(0);
        await expect(page.locator("footer")).toHaveCount(0);
        await expect(
            page.getByRole("link", { name: "PetShop Store - Página inicial" })
        ).toBeVisible();
        await expect(
            page.getByRole("link", { name: /Voltar para a loja/i })
        ).toHaveCount(0);

        // Visitante sem login ao clicar no coração de um produto é redirecionado para /login
        await page.goto("/produto");
        const primeiroBotaoFavorito = page
            .getByRole("button", { name: /Adicionar .* aos favoritos/i })
            .first();
        await expect(primeiroBotaoFavorito).toBeVisible();
        await primeiroBotaoFavorito.click();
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

    test("bloqueia APIs protegidas, webhooks sem assinatura válida e payload inválido no chat", async ({
        request,
    }) => {
        // Upload administrativo exige sessão de administrador (middleware oculta com 404)
        const respostaUpload = await request.post("/api/admin/upload-imagem");
        expect(respostaUpload.status()).toBe(404);
        await expect(respostaUpload.json()).resolves.toMatchObject({
            erro: "Não encontrado",
        });

        // Webhook do Stripe rejeita requisições sem assinatura ou com assinatura forjada
        const stripeSemAssinatura = await request.post("/api/webhook/stripe", {
            data: "{}",
        });
        expect(stripeSemAssinatura.status()).toBe(400);

        const stripeAssinaturaInvalida = await request.post("/api/webhook/stripe", {
            headers: {
                "stripe-signature": "t=1700000000,v1=assinatura_invalida_e2e",
            },
            data: "{}",
        });
        expect(stripeAssinaturaInvalida.status()).toBe(400);

        // Webhook do Clerk rejeita payloads sem headers de assinatura Svix válidos
        const clerkSemAssinatura = await request.post("/api/webhook/clerk", {
            data: "{}",
        });
        expect(clerkSemAssinatura.status()).toBe(400);

        // Chat valida entrada antes de acionar a IA externa
        const chatInvalido = await request.post("/api/chat", {
            data: { messages: [] },
        });
        expect(chatInvalido.status()).toBe(400);
        await expect(chatInvalido.json()).resolves.toMatchObject({
            erro: "Mensagens inválidas.",
        });
    });
});
