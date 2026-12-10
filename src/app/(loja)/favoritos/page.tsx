import { Suspense } from "react";

import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AvisoDeErro } from "@/components/AvisoDeErro";
import { PaginaConteudo } from "@/components/PaginaConteudo";
import { buscarProdutosFavoritosDoUsuario } from "@/lib/dados/favorito";

import { ListaFavoritos } from "./_components/ListaFavoritos";
import { SkeletonFavoritos } from "./_components/SkeletonFavoritos";

export const metadata: Metadata = {
    title: "Favoritos",
    description: "Produtos salvos na sua conta na PetShop Store.",
};

async function ConteudoFavoritos() {
    const { userId } = await auth();

    if (!userId) {
        redirect("/login");
    }

    let produtosFavoritos;
    try {
        produtosFavoritos = await buscarProdutosFavoritosDoUsuario(userId);
    } catch (erro) {
        console.error("Erro ao carregar favoritos:", erro);
        return (
            <PaginaConteudo>
                <AvisoDeErro mensagem="Não foi possível carregar seus favoritos agora. Tente novamente." />
            </PaginaConteudo>
        );
    }

    return (
        <PaginaConteudo>
            <ListaFavoritos produtosIniciais={produtosFavoritos} />
        </PaginaConteudo>
    );
}

export default function PaginaFavoritos() {
    return (
        <Suspense fallback={<SkeletonFavoritos />}>
            <ConteudoFavoritos />
        </Suspense>
    );
}
