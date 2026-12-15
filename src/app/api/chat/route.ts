import Groq from "groq-sdk";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
    assinaturaDaMensagemEhValida,
    assinarMensagemDoAssistente,
} from "@/lib/agente/assinatura-de-mensagem";
import { carregarPromptDoSistema } from "@/lib/agente/carregar-prompt";
import {
    MAXIMO_DE_CARACTERES_POR_MENSAGEM,
    MAXIMO_DE_ITENS_NO_CARRINHO,
    MAXIMO_DE_MENSAGENS_NO_HISTORICO,
    MAXIMO_DE_VOLTAS_COM_FERRAMENTAS,
    QUANTIDADE_MAXIMA_POR_ITEM,
} from "@/lib/agente/limites";
import { requisicaoEstaPermitida } from "@/lib/agente/limite-de-requisicoes";
import { criarFerramentas } from "@/lib/agente/tools";
import type { ItemDoCarrinhoDoCliente } from "@/lib/agente/tools/tipos";

const clienteGroq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const MODELO_DE_IA = "openai/gpt-oss-20b";
const TEMPERATURA_DO_MODELO = 0.2;

const AVISO_DE_HISTORICO_TRUNCADO =
    "Parte da conversa anterior foi omitida por limite de contexto. Se faltar alguma informação, pergunte ao cliente em vez de supor.";

const esquemaDoItemDoCarrinho = z.object({
    produtoId: z.number().int().positive(),
    quantidade: z.number().int().min(1).max(QUANTIDADE_MAXIMA_POR_ITEM),
});

// Um item inválido não derruba o chat: ele é descartado e o restante do
// carrinho continua sendo usado.
function sanitizarCarrinho(carrinhoRecebido: unknown): ItemDoCarrinhoDoCliente[] | null {
    if (carrinhoRecebido === undefined || carrinhoRecebido === null) {
        return [];
    }

    if (!Array.isArray(carrinhoRecebido)) {
        return null;
    }

    const itensValidos = carrinhoRecebido
        .slice(0, MAXIMO_DE_ITENS_NO_CARRINHO)
        .flatMap((item) => {
            const validacao = esquemaDoItemDoCarrinho.safeParse(item);
            return validacao.success ? [validacao.data] : [];
        });

    const quantidadeDeItensIgnorados = carrinhoRecebido.length - itensValidos.length;

    if (quantidadeDeItensIgnorados > 0) {
        console.warn(
            `[chat] ${quantidadeDeItensIgnorados} item(ns) do carrinho foram ignorados por serem inválidos ou excederem o limite de ${MAXIMO_DE_ITENS_NO_CARRINHO}.`
        );
    }

    return itensValidos;
}

type MensagemRecebida = {
    role?: unknown;
    content?: unknown;
    assinatura?: unknown;
};

type MensagemDoHistorico = {
    role: "user" | "assistant";
    content: string;
};

function descreverErroDaFerramenta(erro: unknown): string {
    if (erro instanceof z.ZodError) {
        const camposComProblema = erro.issues
            .map((problema) => problema.path.join(".") || problema.message)
            .join(", ");

        return `Argumentos inválidos para a ferramenta (${camposComProblema}). Use exatamente os nomes de campos da definição.`;
    }

    if (erro instanceof SyntaxError) {
        return "Os argumentos da ferramenta não são um JSON válido.";
    }

    return "Não foi possível executar esta ação agora.";
}

function mensagemEhValidaParaOHistorico(
    mensagem: unknown
): mensagem is MensagemDoHistorico {
    if (!mensagem || typeof mensagem !== "object") {
        return false;
    }

    const { role, content, assinatura } = mensagem as MensagemRecebida;

    if (typeof content !== "string") {
        return false;
    }

    if (role === "user") {
        return true;
    }

    if (role !== "assistant") {
        return false;
    }

    // Mensagens do assistente só entram se tiverem sido assinadas pelo servidor.
    return assinaturaDaMensagemEhValida(content, assinatura);
}

export async function POST(requisicao: Request) {
    const ipDoCliente =
        requisicao.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "desconhecido";

    try {
        if (!(await requisicaoEstaPermitida(ipDoCliente))) {
            return NextResponse.json(
                { erro: "Muitas mensagens em pouco tempo. Aguarde um instante." },
                { status: 429 }
            );
        }

        let corpoBruto: unknown;
        try {
            corpoBruto = await requisicao.json();
        } catch {
            return NextResponse.json({ erro: "Corpo da requisição inválido." }, { status: 400 });
        }

        if (!corpoBruto || typeof corpoBruto !== "object" || Array.isArray(corpoBruto)) {
            return NextResponse.json({ erro: "Corpo da requisição inválido." }, { status: 400 });
        }

        const corpoDaRequisicao = corpoBruto as { messages?: unknown; carrinho?: unknown };
        const mensagensRecebidas = corpoDaRequisicao.messages;

        const mensagensSaoValidas =
            Array.isArray(mensagensRecebidas) && mensagensRecebidas.length > 0;

        if (!mensagensSaoValidas) {
            return NextResponse.json({ erro: "Mensagens inválidas." }, { status: 400 });
        }

        const itensDoCarrinho = sanitizarCarrinho(corpoDaRequisicao.carrinho);

        if (itensDoCarrinho === null) {
            return NextResponse.json({ erro: "Carrinho inválido." }, { status: 400 });
        }

        const mensagensValidasParaOHistorico = (mensagensRecebidas as unknown[])
            .filter(mensagemEhValidaParaOHistorico)
            .map((mensagem) => ({
                role: mensagem.role,
                content: mensagem.content,
            }));

        const historicoFoiTruncado =
            mensagensValidasParaOHistorico.length > MAXIMO_DE_MENSAGENS_NO_HISTORICO;

        const historicoDaConversa = mensagensValidasParaOHistorico.slice(
            -MAXIMO_DE_MENSAGENS_NO_HISTORICO
        );

        const historicoTemMensagemDoCliente = historicoDaConversa.some(
            (mensagem) => mensagem.role === "user"
        );

        if (!historicoTemMensagemDoCliente) {
            return NextResponse.json(
                { erro: "A conversa precisa ter ao menos uma mensagem do cliente." },
                { status: 400 }
            );
        }

        const algumaMensagemExcedeOTamanho = historicoDaConversa.some(
            (mensagem) =>
                mensagem.role === "user" &&
                mensagem.content.length > MAXIMO_DE_CARACTERES_POR_MENSAGEM
        );

        if (algumaMensagemExcedeOTamanho) {
            return NextResponse.json({ erro: "Mensagem muito longa." }, { status: 400 });
        }

        const { definicoes, executores } = criarFerramentas(itensDoCarrinho);

        const avisoDeHistoricoTruncado: { role: "system"; content: string }[] =
            historicoFoiTruncado
                ? [{ role: "system", content: AVISO_DE_HISTORICO_TRUNCADO }]
                : [];

        const mensagensParaOGroq: Parameters<
            typeof clienteGroq.chat.completions.create
        >[0]["messages"] = [
            { role: "system", content: carregarPromptDoSistema() },
            ...avisoDeHistoricoTruncado,
            ...historicoDaConversa,
        ];

        // Ações para o navegador executar depois (ex.: mexer no carrinho).
        const acoesParaONavegador: unknown[] = [];

        for (let volta = 0; volta < MAXIMO_DE_VOLTAS_COM_FERRAMENTAS; volta++) {
            const respostaDoGroq = await clienteGroq.chat.completions.create({
                model: MODELO_DE_IA,
                temperature: TEMPERATURA_DO_MODELO,
                messages: mensagensParaOGroq,
                tools: definicoes,
            });

            const mensagemDoAssistente = respostaDoGroq.choices[0]?.message;
            if (!mensagemDoAssistente) {
                return NextResponse.json(
                    { erro: "Não consegui gerar uma resposta agora." },
                    { status: 502 }
                );
            }
            const pedidosDeFerramenta = mensagemDoAssistente.tool_calls ?? [];

            // Sem pedido de ferramenta = é a resposta final para o cliente
            if (pedidosDeFerramenta.length === 0) {
                const conteudoDaResposta = mensagemDoAssistente.content ?? "";

                return NextResponse.json({
                    message: {
                        role: "assistant",
                        content: conteudoDaResposta,
                        assinatura: assinarMensagemDoAssistente(conteudoDaResposta),
                    },
                    acoes: acoesParaONavegador,
                });
            }

            mensagensParaOGroq.push(mensagemDoAssistente);

            for (const pedido of pedidosDeFerramenta) {
                const executar = executores[pedido.function.name];
                let resultado: unknown;

                if (!executar) {
                    resultado = { erro: "Ferramenta desconhecida." };
                } else {
                    try {
                        const argumentos = JSON.parse(pedido.function.arguments);
                        resultado = await executar(argumentos);
                    } catch (erro) {
                        console.error(
                            "Erro na ferramenta:",
                            pedido.function.name,
                            "Argumentos:",
                            pedido.function.arguments,
                            erro
                        );
                        resultado = { erro: descreverErroDaFerramenta(erro) };
                    }
                }

                // Separa a ação do navegador ANTES de enviar o resultado ao modelo
                if (
                    resultado &&
                    typeof resultado === "object" &&
                    "acaoParaONavegador" in resultado
                ) {
                    const resultadoDaFerramenta = resultado as {
                        acaoParaONavegador?: unknown;
                    };
                    acoesParaONavegador.push(resultadoDaFerramenta.acaoParaONavegador);
                    delete resultadoDaFerramenta.acaoParaONavegador;
                }

                mensagensParaOGroq.push({
                    role: "tool",
                    tool_call_id: pedido.id,
                    content: JSON.stringify(resultado),
                });
            }
        }

        return NextResponse.json(
            { erro: "O assistente demorou demais para responder." },
            { status: 500 }
        );
    } catch (erro) {
        console.error("Erro no /api/chat:", erro);
        return NextResponse.json({ erro: "Erro ao processar a mensagem." }, { status: 500 });
    }
}
