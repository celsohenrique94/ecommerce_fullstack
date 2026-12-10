"use client";

import type { MouseEvent } from "react";

import { faHeart as faHeartRegular } from "@fortawesome/free-regular-svg-icons";
import { faHeart as faHeartSolid } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/navigation";

import { alternarFavorito } from "@/lib/acoes/favoritos";
import { usarFavoritos } from "@/lib/favoritos/favoritos";

interface BotaoFavoritoProps {
    produtoId: number;
    nomeProduto?: string;
    variante?: "card" | "detalhe";
    aoAlterar?: (favoritado: boolean) => void;
}

export function BotaoFavorito({
    produtoId,
    nomeProduto = "produto",
    variante = "card",
    aoAlterar,
}: BotaoFavoritoProps) {
    const router = useRouter();
    const favoritado = usarFavoritos((estado) => estado.ids.includes(produtoId));
    const emAndamento = usarFavoritos((estado) => Boolean(estado.emAndamento[produtoId]));

    async function aoClicar(evento: MouseEvent<HTMLButtonElement>) {
        evento.preventDefault();
        evento.stopPropagation();

        if (emAndamento) return;

        const estadoAtual = usarFavoritos.getState();

        if (estadoAtual.authCarregado && !estadoAtual.usuarioAutenticadoId) {
            router.push("/login");
            return;
        }

        // Atualização otimista no store local com rollback para estadoAnterior em caso de erro ou sessão expirada.
        const estadoAnterior = favoritado;
        const proximoEstado = !estadoAnterior;

        estadoAtual.definirEmAndamento(produtoId, true);
        estadoAtual.definirFavoritoLocal(produtoId, proximoEstado);

        try {
            const resultado = await alternarFavorito(produtoId);

            if (!resultado.sucesso) {
                usarFavoritos.getState().definirFavoritoLocal(produtoId, estadoAnterior);

                if (resultado.erro === "NAO_AUTENTICADO") {
                    router.push("/login");
                }
                return;
            }

            usarFavoritos.getState().definirFavoritoLocal(produtoId, resultado.favoritado);
            aoAlterar?.(resultado.favoritado);
        } catch {
            usarFavoritos.getState().definirFavoritoLocal(produtoId, estadoAnterior);
        } finally {
            usarFavoritos.getState().definirEmAndamento(produtoId, false);
        }
    }

    const textoAcessivel = favoritado
        ? `Remover ${nomeProduto} dos favoritos`
        : `Adicionar ${nomeProduto} aos favoritos`;

    const classesBase =
        variante === "detalhe"
            ? "inline-flex items-center justify-center shrink-0 w-10 h-10 rounded-full border-0 bg-superficie-quente/80 cursor-pointer [transition:background-color_0.2s,transform_0.2s] hover:bg-superficie-quente hover:scale-105 disabled:opacity-60 disabled:cursor-wait"
            : "inline-flex items-center justify-center w-8 h-8 rounded-full border-0 bg-white/90 shadow-cartao cursor-pointer [transition:background-color_0.2s,transform_0.2s] hover:bg-white hover:scale-110 disabled:opacity-60 disabled:cursor-wait";

    return (
        <button
            type="button"
            aria-label={textoAcessivel}
            aria-pressed={favoritado}
            title={favoritado ? "Remover dos favoritos" : "Salvar nos favoritos"}
            disabled={emAndamento}
            onClick={aoClicar}
            className={classesBase}
        >
            <FontAwesomeIcon
                icon={favoritado ? faHeartSolid : faHeartRegular}
                aria-hidden="true"
                className={`text-[1rem] [transition:color_0.15s] ${
                    favoritado
                        ? "text-[#dc2626]"
                        : "text-texto-suave hover:text-[#dc2626]"
                }`}
            />
        </button>
    );
}
