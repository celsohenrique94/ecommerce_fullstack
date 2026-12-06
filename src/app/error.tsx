"use client";

import { useEffect } from "react";

import Link from "next/link";

import { PaginaConteudo } from "@/components/PaginaConteudo";
import { PainelCartao } from "@/components/PainelCartao";

interface PaginaComErroProps {
    error: Error & { digest?: string };
    reset: () => void;
}

export default function PaginaComErro({ error, reset }: PaginaComErroProps) {
    useEffect(() => {
        console.error("Erro ao renderizar a página:", error);
    }, [error]);

    return (
        <PaginaConteudo>
            <PainelCartao className="mx-auto max-w-[560px] text-center">
                <h1 className="mb-2 text-[1.5rem] text-texto-item">
                    Não foi possível carregar esta página
                </h1>
                <p className="mb-6 text-[0.9rem] leading-[1.5] text-texto-suave">
                    Tente novamente em instantes. Se o problema continuar, volte para a página inicial.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                    <button
                        type="button"
                        onClick={reset}
                        className="px-5 py-2.5 text-[0.85rem] font-semibold font-[inherit] text-white bg-botao-destaque border-none rounded-lg cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover"
                    >
                        Tentar novamente
                    </button>
                    <Link
                        href="/"
                        className="inline-block px-5 py-2.5 text-[0.85rem] font-semibold text-texto-item bg-white [border:var(--bordaPadrao)] rounded-lg no-underline"
                    >
                        Ir para a página inicial
                    </Link>
                </div>
            </PainelCartao>
        </PaginaConteudo>
    );
}
