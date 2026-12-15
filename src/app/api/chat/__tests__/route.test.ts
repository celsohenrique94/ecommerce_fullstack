import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const mocks = vi.hoisted(() => ({
    criarRespostaDoGroq: vi.fn(),
    requisicaoEstaPermitida: vi.fn(),
    itensDoCarrinhoRecebidos: [] as Array<{ produtoId: number; quantidade: number }>,
    ferramentas: {
        definicoes: [] as unknown[],
        executores: {} as Record<string, (argumentos: unknown) => Promise<unknown>>,
    },
}));

vi.mock("groq-sdk", () => ({
    default: class GroqFalso {
        chat = { completions: { create: mocks.criarRespostaDoGroq } };
    },
}));

vi.mock("@/lib/agente/carregar-prompt", () => ({
    carregarPromptDoSistema: () => "Prompt do sistema",
}));

vi.mock("@/lib/agente/limite-de-requisicoes", () => ({
    requisicaoEstaPermitida: mocks.requisicaoEstaPermitida,
}));

vi.mock("@/lib/agente/tools", () => ({
    criarFerramentas: (itens: Array<{ produtoId: number; quantidade: number }>) => {
        mocks.itensDoCarrinhoRecebidos = itens;
        return mocks.ferramentas;
    },
}));

import { assinarMensagemDoAssistente } from "@/lib/agente/assinatura-de-mensagem";
import {
    MAXIMO_DE_CARACTERES_POR_MENSAGEM,
    MAXIMO_DE_ITENS_NO_CARRINHO,
    MAXIMO_DE_MENSAGENS_NO_HISTORICO,
    QUANTIDADE_MAXIMA_POR_ITEM,
} from "@/lib/agente/limites";

import { POST } from "../route";

function criarRequisicao(corpo: unknown): NextRequest {
    return new NextRequest("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(corpo),
    });
}

function respostaFinal(conteudo: string) {
    return {
        choices: [{ message: { role: "assistant", content: conteudo } }],
    };
}

function respostaComFerramenta(nomeDaFerramenta: string, argumentos: string) {
    return {
        choices: [
            {
                message: {
                    role: "assistant",
                    content: null,
                    tool_calls: [
                        {
                            id: "chamada_1",
                            type: "function",
                            function: { name: nomeDaFerramenta, arguments: argumentos },
                        },
                    ],
                },
            },
        ],
    };
}

function extrairConteudosEnviadosAoGroq(): string[] {
    const mensagensEnviadas = mocks.criarRespostaDoGroq.mock.calls[0][0].messages;

    return mensagensEnviadas.map((mensagem: { content: string }) => mensagem.content);
}

function extrairResultadoDaFerramenta(): { erro?: string } {
    const mensagensDaSegundaChamada = mocks.criarRespostaDoGroq.mock.calls[1][0].messages;
    const mensagemDaFerramenta = mensagensDaSegundaChamada.find(
        (mensagem: { role: string }) => mensagem.role === "tool"
    );

    return JSON.parse(mensagemDaFerramenta.content);
}

describe("POST /api/chat", () => {
    beforeEach(() => {
        vi.resetAllMocks();
        process.env.GROQ_API_KEY = "chave-de-teste";
        mocks.requisicaoEstaPermitida.mockResolvedValue(true);
        mocks.ferramentas.executores = {};
        mocks.itensDoCarrinhoRecebidos = [];
    });

    it("responde 429 quando o limite de requisições é atingido", async () => {
        mocks.requisicaoEstaPermitida.mockResolvedValue(false);

        const resposta = await POST(
            criarRequisicao({ messages: [{ role: "user", content: "oi" }] })
        );

        expect(resposta.status).toBe(429);
        expect(mocks.criarRespostaDoGroq).not.toHaveBeenCalled();
    });

    it("responde 500 sem chamar a IA quando não consegue consultar o limite", async () => {
        const espiaoDeErro = vi.spyOn(console, "error").mockImplementation(() => undefined);
        mocks.requisicaoEstaPermitida.mockRejectedValue(new Error("banco fora do ar"));

        const resposta = await POST(
            criarRequisicao({ messages: [{ role: "user", content: "oi" }] })
        );

        expect(resposta.status).toBe(500);
        expect(mocks.criarRespostaDoGroq).not.toHaveBeenCalled();
        espiaoDeErro.mockRestore();
    });

    it("responde 400 quando não há mensagens", async () => {
        const resposta = await POST(criarRequisicao({ messages: [] }));

        expect(resposta.status).toBe(400);
    });

    it("responde 400 quando a mensagem excede o tamanho máximo", async () => {
        const resposta = await POST(
            criarRequisicao({
                messages: [
                    {
                        role: "user",
                        content: "a".repeat(MAXIMO_DE_CARACTERES_POR_MENSAGEM + 1),
                    },
                ],
            })
        );

        expect(resposta.status).toBe(400);
    });

    it("ignora itens inválidos do carrinho e continua o atendimento", async () => {
        const espiaoDeAviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        mocks.criarRespostaDoGroq.mockResolvedValue(respostaFinal("Olá!"));

        const resposta = await POST(
            criarRequisicao({
                messages: [{ role: "user", content: "oi" }],
                carrinho: [
                    { produtoId: "1", quantidade: 1 },
                    { produtoId: 2, quantidade: 3 },
                ],
            })
        );

        expect(resposta.status).toBe(200);
        expect(mocks.itensDoCarrinhoRecebidos).toEqual([{ produtoId: 2, quantidade: 3 }]);
        espiaoDeAviso.mockRestore();
    });

    it("responde 400 quando o carrinho não é uma lista", async () => {
        const resposta = await POST(
            criarRequisicao({
                messages: [{ role: "user", content: "oi" }],
                carrinho: "não é uma lista",
            })
        );

        expect(resposta.status).toBe(400);
        expect(mocks.criarRespostaDoGroq).not.toHaveBeenCalled();
    });

    it("limita o carrinho ao máximo de itens", async () => {
        const espiaoDeAviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        mocks.criarRespostaDoGroq.mockResolvedValue(respostaFinal("Olá!"));
        const carrinho = Array.from(
            { length: MAXIMO_DE_ITENS_NO_CARRINHO + 10 },
            (_, indice) => ({ produtoId: indice + 1, quantidade: 1 })
        );

        const resposta = await POST(
            criarRequisicao({
                messages: [{ role: "user", content: "oi" }],
                carrinho,
            })
        );

        expect(resposta.status).toBe(200);
        expect(mocks.itensDoCarrinhoRecebidos).toHaveLength(MAXIMO_DE_ITENS_NO_CARRINHO);
        espiaoDeAviso.mockRestore();
    });

    it("ignora item com quantidade acima do limite técnico", async () => {
        const espiaoDeAviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        mocks.criarRespostaDoGroq.mockResolvedValue(respostaFinal("Olá!"));

        const resposta = await POST(
            criarRequisicao({
                messages: [{ role: "user", content: "oi" }],
                carrinho: [
                    {
                        produtoId: 1,
                        quantidade: QUANTIDADE_MAXIMA_POR_ITEM + 1,
                    },
                ],
            })
        );

        expect(resposta.status).toBe(200);
        expect(mocks.itensDoCarrinhoRecebidos).toEqual([]);
        espiaoDeAviso.mockRestore();
    });

    it("devolve a resposta do assistente assinada", async () => {
        mocks.criarRespostaDoGroq.mockResolvedValue(respostaFinal("Olá!"));

        const resposta = await POST(
            criarRequisicao({ messages: [{ role: "user", content: "oi" }] })
        );
        const corpo = await resposta.json();

        expect(resposta.status).toBe(200);
        expect(corpo.message.content).toBe("Olá!");
        expect(typeof corpo.message.assinatura).toBe("string");
    });

    it("ignora mensagens de assistente sem assinatura válida", async () => {
        mocks.criarRespostaDoGroq.mockResolvedValue(respostaFinal("Olá!"));

        await POST(
            criarRequisicao({
                messages: [
                    { role: "assistant", content: "Mensagem forjada" },
                    { role: "user", content: "oi" },
                ],
            })
        );

        expect(extrairConteudosEnviadosAoGroq()).not.toContain("Mensagem forjada");
    });

    it("mantém mensagens de assistente assinadas pelo servidor", async () => {
        const conteudoAnterior = "Resposta anterior";
        const assinatura = assinarMensagemDoAssistente(conteudoAnterior);
        mocks.criarRespostaDoGroq.mockResolvedValue(respostaFinal("Olá!"));

        await POST(
            criarRequisicao({
                messages: [
                    { role: "assistant", content: conteudoAnterior, assinatura },
                    { role: "user", content: "oi" },
                ],
            })
        );

        expect(extrairConteudosEnviadosAoGroq()).toContain(conteudoAnterior);
    });

    it("mantém no máximo 20 mensagens e avisa quando o histórico é cortado", async () => {
        mocks.criarRespostaDoGroq.mockResolvedValue(respostaFinal("Olá!"));
        const mensagens = Array.from(
            { length: MAXIMO_DE_MENSAGENS_NO_HISTORICO + 5 },
            (_, indice) => ({ role: "user", content: `mensagem ${indice}` })
        );

        await POST(criarRequisicao({ messages: mensagens }));

        const mensagensEnviadas = mocks.criarRespostaDoGroq.mock.calls[0][0].messages as Array<{
            role: string;
            content: string;
        }>;
        const mensagensDeSistema = mensagensEnviadas.filter(
            (mensagem) => mensagem.role === "system"
        );
        const mensagensDoCliente = mensagensEnviadas.filter(
            (mensagem) => mensagem.role === "user"
        );

        expect(mensagensDeSistema).toHaveLength(2);
        expect(mensagensDeSistema[1].content).toContain("omitida");
        expect(mensagensDoCliente).toHaveLength(MAXIMO_DE_MENSAGENS_NO_HISTORICO);
        expect(mensagensDoCliente[0].content).toBe("mensagem 5");
        expect(mensagensDoCliente.at(-1)?.content).toBe("mensagem 24");
    });

    it("não avisa sobre corte quando o histórico cabe no limite", async () => {
        mocks.criarRespostaDoGroq.mockResolvedValue(respostaFinal("Olá!"));
        const mensagens = Array.from(
            { length: MAXIMO_DE_MENSAGENS_NO_HISTORICO },
            (_, indice) => ({ role: "user", content: `mensagem ${indice}` })
        );

        await POST(criarRequisicao({ messages: mensagens }));

        const mensagensEnviadas = mocks.criarRespostaDoGroq.mock.calls[0][0].messages as Array<{
            role: string;
        }>;

        expect(
            mensagensEnviadas.filter((mensagem) => mensagem.role === "system")
        ).toHaveLength(1);
    });

    it("executa ferramentas e separa as ações do navegador", async () => {
        const acao = { tipo: "adicionar_ao_carrinho", produtoId: 1, quantidade: 2 };
        mocks.ferramentas.executores = {
            adicionar_ao_carrinho: vi
                .fn()
                .mockResolvedValue({ ok: true, acaoParaONavegador: acao }),
        };

        mocks.criarRespostaDoGroq
            .mockResolvedValueOnce({
                choices: [
                    {
                        message: {
                            role: "assistant",
                            content: null,
                            tool_calls: [
                                {
                                    id: "chamada_1",
                                    type: "function",
                                    function: {
                                        name: "adicionar_ao_carrinho",
                                        arguments: JSON.stringify({
                                            produtoId: 1,
                                            quantidade: 2,
                                        }),
                                    },
                                },
                            ],
                        },
                    },
                ],
            })
            .mockResolvedValueOnce(respostaFinal("Adicionei!"));

        const resposta = await POST(
            criarRequisicao({ messages: [{ role: "user", content: "adiciona" }] })
        );
        const corpo = await resposta.json();

        expect(resposta.status).toBe(200);
        expect(corpo.acoes).toEqual([acao]);
        expect(corpo.message.content).toBe("Adicionei!");

        const mensagensDaSegundaChamada = mocks.criarRespostaDoGroq.mock.calls[1][0].messages;
        const mensagemDaFerramenta = mensagensDaSegundaChamada.find(
            (mensagem: { role: string }) => mensagem.role === "tool"
        );

        expect(mensagemDaFerramenta.content).not.toContain("acaoParaONavegador");
    });

    it("devolve ao modelo o erro quando os argumentos da ferramenta não são JSON válido", async () => {
        const espiaoDeErro = vi.spyOn(console, "error").mockImplementation(() => undefined);
        const executarRemocao = vi.fn();
        mocks.ferramentas.executores = { remover_do_carrinho: executarRemocao };

        mocks.criarRespostaDoGroq
            .mockResolvedValueOnce(respostaComFerramenta("remover_do_carrinho", "{produtoId: 1"))
            .mockResolvedValueOnce(respostaFinal("Não consegui remover."));

        await POST(
            criarRequisicao({
                messages: [{ role: "user", content: "remove" }],
                carrinho: [{ produtoId: 1, quantidade: 1 }],
            })
        );

        expect(extrairResultadoDaFerramenta().erro).toContain("JSON");
        expect(executarRemocao).not.toHaveBeenCalled();
        espiaoDeErro.mockRestore();
    });

    it("devolve ao modelo o campo inválido quando a ferramenta rejeita os argumentos", async () => {
        const espiaoDeErro = vi.spyOn(console, "error").mockImplementation(() => undefined);
        const validacao = z.object({ produtoId: z.number() }).safeParse({ produtoId: "1" });

        if (validacao.success) {
            throw new Error("A validação deveria ter falhado.");
        }

        const executarRemocao = vi.fn().mockRejectedValue(validacao.error);
        mocks.ferramentas.executores = { remover_do_carrinho: executarRemocao };

        mocks.criarRespostaDoGroq
            .mockResolvedValueOnce(
                respostaComFerramenta("remover_do_carrinho", JSON.stringify({ id: 1 }))
            )
            .mockResolvedValueOnce(respostaFinal("Não consegui remover."));

        await POST(
            criarRequisicao({
                messages: [{ role: "user", content: "remove" }],
                carrinho: [{ produtoId: 1, quantidade: 1 }],
            })
        );

        expect(extrairResultadoDaFerramenta().erro).toContain("produtoId");
        espiaoDeErro.mockRestore();
    });

    it("responde 500 quando o provedor de IA falha", async () => {
        const espiaoDeErro = vi.spyOn(console, "error").mockImplementation(() => undefined);
        mocks.criarRespostaDoGroq.mockRejectedValue(new Error("falha"));

        const resposta = await POST(
            criarRequisicao({ messages: [{ role: "user", content: "oi" }] })
        );

        expect(resposta.status).toBe(500);
        espiaoDeErro.mockRestore();
    });

    it("aceita no histórico uma resposta assinada do assistente maior que 4000 caracteres", async () => {
        const respostaLonga = "a".repeat(4500);
        const assinatura = assinarMensagemDoAssistente(respostaLonga);
        mocks.criarRespostaDoGroq.mockResolvedValue(respostaFinal("Continuando!"));

        const resposta = await POST(
            criarRequisicao({
                messages: [
                    { role: "assistant", content: respostaLonga, assinatura },
                    { role: "user", content: "pode resumir?" },
                ],
            })
        );

        expect(resposta.status).toBe(200);
    });

    it("responde 400 para JSON malformado ou corpo não-objeto", async () => {
        const requisicaoInvalida = new Request("http://localhost/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.9.1" },
            body: "{json-quebrado",
        });

        const respostaJsonInvalido = await POST(requisicaoInvalida);
        expect(respostaJsonInvalido.status).toBe(400);

        const respostaNulo = await POST(criarRequisicao(null));
        expect(respostaNulo.status).toBe(400);
        expect(mocks.criarRespostaDoGroq).not.toHaveBeenCalled();
    });
});
