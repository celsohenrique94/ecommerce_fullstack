"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

export type ResultadoIdsFavoritos =
    | { sucesso: true; ids: number[] }
    | { sucesso: false; ids: number[] };

export type ErroFavorito =
    | "NAO_AUTENTICADO"
    | "PRODUTO_INVALIDO"
    | "PRODUTO_INDISPONIVEL"
    | "ERRO_INTERNO";

export type ResultadoAlternarFavorito =
    | { sucesso: true; favoritado: boolean }
    | { sucesso: false; erro: ErroFavorito };

export async function buscarIdsFavoritosDoUsuario(): Promise<ResultadoIdsFavoritos> {
    try {
        const { userId } = await auth();

        if (!userId) {
            return { sucesso: true, ids: [] };
        }

        const usuario = await prisma.usuario.findUnique({
            where: { clerk_id: userId },
            select: { id: true },
        });

        if (!usuario) {
            return { sucesso: true, ids: [] };
        }

        const favoritos = await prisma.favorito.findMany({
            where: {
                usuario_id: usuario.id,
                produto: { ativo: true },
            },
            orderBy: { criado_em: "desc" },
            select: { produto_id: true },
        });

        return {
            sucesso: true,
            ids: favoritos.map((item) => item.produto_id),
        };
    } catch (erro) {
        console.error("Erro ao buscar favoritos do usuário:", erro);
        return { sucesso: false, ids: [] };
    }
}

export async function alternarFavorito(
    produtoId: number
): Promise<ResultadoAlternarFavorito> {
    if (!Number.isInteger(produtoId) || produtoId <= 0) {
        return { sucesso: false, erro: "PRODUTO_INVALIDO" };
    }

    try {
        const { userId } = await auth();

        if (!userId) {
            return { sucesso: false, erro: "NAO_AUTENTICADO" };
        }

        const usuario = await prisma.usuario.findUnique({
            where: { clerk_id: userId },
            select: { id: true },
        });

        if (!usuario) {
            return { sucesso: false, erro: "NAO_AUTENTICADO" };
        }

        const chaveComposta = {
            usuario_id_produto_id: {
                usuario_id: usuario.id,
                produto_id: produtoId,
            },
        };

        const favoritoExistente = await prisma.favorito.findUnique({
            where: chaveComposta,
            select: { produto_id: true },
        });

        // Usa deleteMany e upsert idempotentes em vez de delete/create para evitar P2025/P2002 em cliques duplos ou abas simultâneas.
        if (favoritoExistente) {
            await prisma.favorito.deleteMany({
                where: {
                    usuario_id: usuario.id,
                    produto_id: produtoId,
                },
            });
            revalidatePath("/favoritos");
            return { sucesso: true, favoritado: false };
        }

        const produtoAtivo = await prisma.produto.findFirst({
            where: { id: produtoId, ativo: true },
            select: { id: true },
        });

        if (!produtoAtivo) {
            return { sucesso: false, erro: "PRODUTO_INDISPONIVEL" };
        }

        await prisma.favorito.upsert({
            where: chaveComposta,
            update: {},
            create: {
                usuario_id: usuario.id,
                produto_id: produtoId,
            },
        });

        revalidatePath("/favoritos");
        return { sucesso: true, favoritado: true };
    } catch (erro) {
        console.error("Erro ao alternar favorito:", erro);
        return { sucesso: false, erro: "ERRO_INTERNO" };
    }
}
