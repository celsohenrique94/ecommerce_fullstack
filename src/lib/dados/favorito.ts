import { prisma } from "@/lib/prisma";

export async function buscarProdutosFavoritosDoUsuario(clerkId: string) {
    const usuario = await prisma.usuario.findUnique({
        where: { clerk_id: clerkId },
        select: { id: true },
    });

    if (!usuario) {
        return [];
    }

    const favoritos = await prisma.favorito.findMany({
        where: {
            usuario_id: usuario.id,
            produto: { ativo: true },
        },
        orderBy: { criado_em: "desc" },
        select: {
            produto: {
                select: {
                    id: true,
                    nome: true,
                    slug: true,
                    url_imagem: true,
                    preco_centavos: true,
                    desconto_percentual: true,
                    estoque: true,
                },
            },
        },
    });

    return favoritos.map((item) => item.produto);
}
