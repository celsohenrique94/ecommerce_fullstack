import { readFileSync } from "node:fs";
import path from "node:path";

let promptEmCache: string | null = null;

export function carregarPromptDoSistema(): string {
    const caminhoDoPrompt = path.join(process.cwd(), "src/lib/agente/AGENTE.md");

    // Em desenvolvimento, lê sempre: editar o AGENTE.md passa a valer sem reiniciar.
    if (process.env.NODE_ENV !== "production") {
        return readFileSync(caminhoDoPrompt, "utf-8");
    }

    if (promptEmCache === null) {
        promptEmCache = readFileSync(caminhoDoPrompt, "utf-8");
    }

    return promptEmCache;
}
