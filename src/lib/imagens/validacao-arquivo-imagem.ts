export const TIPOS_IMAGEM_PERMITIDOS = [
    "image/jpeg",
    "image/png",
    "image/webp",
] as const;

export const ACCEPT_ARQUIVO_IMAGEM = TIPOS_IMAGEM_PERMITIDOS.join(",");
export const TAMANHO_MAXIMO_IMAGEM_BYTES = 5 * 1024 * 1024;

export interface ArquivoImagemValidavel {
    type: string;
    size: number;
}

export function validarArquivoImagem(arquivo: ArquivoImagemValidavel): string | null {
    if (!(TIPOS_IMAGEM_PERMITIDOS as readonly string[]).includes(arquivo.type)) {
        return "Formato inválido. Envie uma imagem JPG, PNG ou WebP.";
    }

    if (arquivo.size <= 0) {
        return "Selecione um arquivo de imagem válido.";
    }

    if (arquivo.size > TAMANHO_MAXIMO_IMAGEM_BYTES) {
        return "A imagem deve ter no máximo 5 MB.";
    }

    return null;
}
