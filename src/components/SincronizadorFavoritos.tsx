"use client";

import { useEffect, useRef } from "react";

import { useAuth } from "@clerk/nextjs";

import { buscarIdsFavoritosDoUsuario } from "@/lib/acoes/favoritos";
import { usarFavoritos } from "@/lib/favoritos/favoritos";

export function SincronizadorFavoritos() {
    const { isLoaded, isSignedIn, userId } = useAuth();
    const ultimoUsuarioSincronizado = useRef<string | null>(null);

    useEffect(() => {
        if (!isLoaded) return;

        if (!isSignedIn || !userId) {
            ultimoUsuarioSincronizado.current = null;
            usarFavoritos.getState().definirSessao(null, true);
            return;
        }

        usarFavoritos.getState().definirSessao(userId, true);

        if (ultimoUsuarioSincronizado.current === userId) {
            return;
        }

        // Marca sincronizado só após o sucesso para evitar que Strict Mode ou falha transitória travem novas tentativas.
        let ativo = true;

        buscarIdsFavoritosDoUsuario()
            .then((resultado) => {
                if (ativo && resultado.sucesso) {
                    ultimoUsuarioSincronizado.current = userId;
                    usarFavoritos.getState().definirIds(resultado.ids);
                }
            })
            .catch((erro) => {
                console.error("Erro ao sincronizar favoritos:", erro);
            });

        return () => {
            ativo = false;
        };
    }, [isLoaded, isSignedIn, userId]);

    return null;
}
