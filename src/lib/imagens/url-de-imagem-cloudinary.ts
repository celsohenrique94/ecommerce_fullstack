const HOSTNAME_DO_CLOUDINARY = "res.cloudinary.com";
const SEGMENTO_UPLOAD_CLOUDINARY = "/image/upload/";
const TRANSFORMACAO_OPEN_GRAPH = "f_jpg,q_auto:good,w_1200,h_630,c_pad,b_white";

export const MENSAGEM_URL_DE_IMAGEM_DO_CLOUDINARY =
    "A URL da imagem deve ser do Cloudinary (https://res.cloudinary.com/...).";

export function urlDeImagemPertenceAoCloudinary(url: string): boolean {
    try {
        const urlAnalisada = new URL(url);

        return (
            urlAnalisada.protocol === "https:" &&
            urlAnalisada.hostname === HOSTNAME_DO_CLOUDINARY
        );
    } catch {
        return false;
    }
}

// Gera uma versão leve em JPG 1200x630 sem corte para prévia no WhatsApp e redes sociais.
export function gerarUrlImagemOpenGraph(url: string): string {
    if (!urlDeImagemPertenceAoCloudinary(url)) {
        return url;
    }

    const urlAnalisada = new URL(url);
    const indiceUpload = urlAnalisada.pathname.indexOf(SEGMENTO_UPLOAD_CLOUDINARY);

    if (indiceUpload === -1 || urlAnalisada.pathname.includes(TRANSFORMACAO_OPEN_GRAPH)) {
        return url;
    }

    const prefixo = urlAnalisada.pathname.slice(
        0,
        indiceUpload + SEGMENTO_UPLOAD_CLOUDINARY.length
    );
    const restante = urlAnalisada.pathname.slice(
        indiceUpload + SEGMENTO_UPLOAD_CLOUDINARY.length
    );

    urlAnalisada.pathname = `${prefixo}${TRANSFORMACAO_OPEN_GRAPH}/${restante}`;
    return urlAnalisada.toString();
}
