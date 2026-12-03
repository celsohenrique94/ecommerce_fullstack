export type TrechoFormatado = {
    tipo: "texto" | "negrito" | "italico";
    conteudo: string;
};

const MARCADORES_DE_FORMATACAO = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;

export function dividirMensagemEmTrechosFormatados(mensagem: string): TrechoFormatado[] {
    return mensagem
        .split(MARCADORES_DE_FORMATACAO)
        .filter((trecho) => trecho.length > 0)
        .map((trecho) => {
            if (trecho.startsWith("**") && trecho.endsWith("**")) {
                return { tipo: "negrito", conteudo: trecho.slice(2, -2) };
            }

            if (trecho.startsWith("*") && trecho.endsWith("*")) {
                return { tipo: "italico", conteudo: trecho.slice(1, -1) };
            }

            return { tipo: "texto", conteudo: trecho };
        });
}
