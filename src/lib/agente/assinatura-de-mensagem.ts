import { createHmac, timingSafeEqual } from "node:crypto";

const CONTEXTO_DA_CHAVE_DE_ASSINATURA = "mensagens-do-assistente";

let chaveDeAssinatura: Buffer | null = null;

function obterChaveDeAssinatura(): Buffer {
    if (chaveDeAssinatura === null) {
        const segredo = process.env.GROQ_API_KEY;

        if (!segredo) {
            throw new Error("GROQ_API_KEY não configurada para assinar mensagens.");
        }

        chaveDeAssinatura = createHmac("sha256", segredo)
            .update(CONTEXTO_DA_CHAVE_DE_ASSINATURA)
            .digest();
    }

    return chaveDeAssinatura;
}

export function assinarMensagemDoAssistente(conteudo: string): string {
    return createHmac("sha256", obterChaveDeAssinatura())
        .update(conteudo)
        .digest("hex");
}

export function assinaturaDaMensagemEhValida(
    conteudo: string,
    assinatura: unknown
): boolean {
    if (typeof assinatura !== "string") {
        return false;
    }

    const assinaturaEsperada = Buffer.from(assinarMensagemDoAssistente(conteudo), "hex");
    const assinaturaRecebida = Buffer.from(assinatura, "hex");

    return (
        assinaturaEsperada.length === assinaturaRecebida.length &&
        timingSafeEqual(assinaturaEsperada, assinaturaRecebida)
    );
}
