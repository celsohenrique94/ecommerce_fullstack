import { createHash } from "node:crypto";

import { urlDeImagemPertenceAoCloudinary } from "./url-de-imagem-cloudinary";

export {
    ACCEPT_ARQUIVO_IMAGEM,
    TAMANHO_MAXIMO_IMAGEM_BYTES,
    TIPOS_IMAGEM_PERMITIDOS,
    validarArquivoImagem,
} from "./validacao-arquivo-imagem";

const TIMEOUT_UPLOAD_CLOUDINARY_MS = 15_000;

export const PASTAS_UPLOAD_PERMITIDAS = ["categorias"] as const;
export type PastaUploadCloudinary = (typeof PASTAS_UPLOAD_PERMITIDAS)[number];

export function validarPastaUpload(valor: unknown): PastaUploadCloudinary | null | undefined {
    if (valor === null || valor === undefined || valor === "") {
        return undefined;
    }

    if (
        typeof valor === "string" &&
        (PASTAS_UPLOAD_PERMITIDAS as readonly string[]).includes(valor)
    ) {
        return valor as PastaUploadCloudinary;
    }

    return null;
}

export function gerarAssinaturaCloudinary(
    timestamp: number,
    apiSecret: string,
    pasta?: PastaUploadCloudinary
): string {
    // O Cloudinary exige os parâmetros assinados em ordem alfabética (folder antes de timestamp)
    const parametrosAssinados = pasta
        ? `folder=${pasta}&timestamp=${timestamp}`
        : `timestamp=${timestamp}`;

    return createHash("sha1")
        .update(`${parametrosAssinados}${apiSecret}`)
        .digest("hex");
}

export type ResultadoUploadCloudinary =
    | { sucesso: true; url: string }
    | { sucesso: false; status: number; erro: string };

export async function enviarImagemParaCloudinary(
    arquivo: File,
    pasta?: PastaUploadCloudinary
): Promise<ResultadoUploadCloudinary> {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloudName || !apiKey || !apiSecret) {
        console.error("Credenciais do Cloudinary não configuradas no ambiente.");
        return {
            sucesso: false,
            status: 503,
            erro: "Upload de imagem não está configurado no servidor. Cole a URL manualmente.",
        };
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const assinatura = gerarAssinaturaCloudinary(timestamp, apiSecret, pasta);

    const dadosEnvio = new FormData();
    dadosEnvio.append("file", arquivo);
    dadosEnvio.append("api_key", apiKey);
    if (pasta) {
        dadosEnvio.append("folder", pasta);
    }
    dadosEnvio.append("timestamp", String(timestamp));
    dadosEnvio.append("signature", assinatura);

    try {
        const resposta = await fetch(
            `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
            {
                method: "POST",
                body: dadosEnvio,
                signal: AbortSignal.timeout(TIMEOUT_UPLOAD_CLOUDINARY_MS),
            }
        );

        if (!resposta.ok) {
            console.error(`Cloudinary retornou status ${resposta.status} no upload.`);
            return {
                sucesso: false,
                status: 502,
                erro: "Não foi possível enviar a imagem para o Cloudinary. Tente novamente ou cole a URL manualmente.",
            };
        }

        const corpo = (await resposta.json()) as { secure_url?: unknown };

        if (
            typeof corpo.secure_url !== "string" ||
            !urlDeImagemPertenceAoCloudinary(corpo.secure_url)
        ) {
            console.error("Resposta inesperada do Cloudinary sem secure_url válida.");
            return {
                sucesso: false,
                status: 502,
                erro: "Resposta inválida ao enviar a imagem. Tente novamente ou cole a URL manualmente.",
            };
        }

        return { sucesso: true, url: corpo.secure_url };
    } catch (erro) {
        console.error("Erro ao enviar imagem para o Cloudinary:", erro);
        return {
            sucesso: false,
            status: 502,
            erro: "Não foi possível enviar a imagem agora. Tente novamente ou cole a URL manualmente.",
        };
    }
}
