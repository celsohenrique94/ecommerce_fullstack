"use client";

import { useEffect, useState } from "react";

import { faHeart } from "@fortawesome/free-regular-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";

import { CardProduto } from "@/app/(loja)/produto/_components/CardProduto";
import { PainelCartao } from "@/components/PainelCartao";
import { usarFavoritos } from "@/lib/favoritos/favoritos";

export interface ProdutoFavorito {
    id: number;
    nome: string;
    slug: string;
    url_imagem: string;
    preco_centavos: number;
    desconto_percentual: number;
    estoque: number;
}

interface ListaFavoritosProps {
    produtosIniciais: ProdutoFavorito[];
}

export function ListaFavoritos({ produtosIniciais }: ListaFavoritosProps) {
    const [idsRemovidos, setIdsRemovidos] = useState<number[]>([]);

    useEffect(() => {
        usarFavoritos
            .getState()
            .definirIds(produtosIniciais.map((produto) => produto.id));
    }, [produtosIniciais]);

    const produtosVisiveis = produtosIniciais.filter(
        (produto) => !idsRemovidos.includes(produto.id)
    );

    function lidarAlteracaoFavorito(produtoId: number, favoritado: boolean) {
        if (!favoritado) {
            setIdsRemovidos((anteriores) =>
                anteriores.includes(produtoId) ? anteriores : [...anteriores, produtoId]
            );
        }
    }

    if (produtosVisiveis.length === 0) {
        return (
            <PainelCartao className="mx-auto max-w-[560px] text-center">
                <div
                    aria-hidden="true"
                    className="mx-auto mb-4 w-14 h-14 rounded-full bg-superficie-quente text-botao-destaque flex items-center justify-center text-[1.5rem]"
                >
                    <FontAwesomeIcon icon={faHeart} />
                </div>
                <h1 className="mb-2 text-[1.45rem] text-texto-item">
                    Sua lista de favoritos está vazia
                </h1>
                <p className="mb-6 text-[0.9rem] leading-[1.5] text-texto-suave">
                    Toque no coração dos produtos que você gostar para salvá-los na sua conta e
                    acessá-los de qualquer dispositivo.
                </p>
                <Link
                    href="/produto"
                    className="inline-block px-5 py-2.5 text-[0.9rem] font-semibold text-white bg-botao-destaque rounded-full no-underline [transition:background-color_0.2s] hover:bg-destaque-hover"
                >
                    Explorar produtos
                </Link>
            </PainelCartao>
        );
    }

    return (
        <section>
            <div className="flex items-center justify-between gap-2.5 mb-6 pb-3 [border-bottom:var(--bordaPadrao)]">
                <h1 className="text-[1.45rem] font-bold text-texto-item">Meus Favoritos</h1>
                <span className="text-[0.85rem] font-normal text-texto-suave">
                    {produtosVisiveis.length}{" "}
                    {produtosVisiveis.length === 1 ? "produto salvo" : "produtos salvos"}
                </span>
            </div>

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 auto-rows-auto min-[900px]:auto-rows-[360px] gap-2.5 md:gap-5">
                {produtosVisiveis.map((produto) => (
                    <CardProduto
                        key={produto.id}
                        produto={produto}
                        aoAlterarFavorito={(favoritado) =>
                            lidarAlteracaoFavorito(produto.id, favoritado)
                        }
                    />
                ))}
            </div>
        </section>
    );
}
