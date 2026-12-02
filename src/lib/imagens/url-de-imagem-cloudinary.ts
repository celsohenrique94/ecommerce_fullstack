const HOSTNAME_DO_CLOUDINARY = "res.cloudinary.com";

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
