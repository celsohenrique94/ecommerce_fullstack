"use client";

import { useEffect } from "react";

import "./globals.css";

interface ErroGlobalProps {
    error: Error & { digest?: string };
    reset: () => void;
}

export default function ErroGlobal({ error, reset }: ErroGlobalProps) {
    useEffect(() => {
        console.error("Erro global na aplicação:", error);
    }, [error]);

    return (
        <html lang="pt-BR">
            <body>
                <main className="flex flex-col items-center justify-center min-h-screen p-6">
                    <div className="p-6 w-full max-w-[480px] text-center bg-white [border:var(--bordaPadrao)] rounded-[10px] shadow-cartao">
                        <h1 className="mb-2 text-[1.4rem] text-texto-item">Algo deu errado</h1>
                        <p className="mb-6 text-[0.9rem] leading-[1.5] text-texto-suave">
                            Não foi possível carregar a loja. Tente novamente em instantes.
                        </p>
                        <button
                            type="button"
                            onClick={reset}
                            className="px-5 py-2.5 text-[0.85rem] font-semibold font-[inherit] text-white bg-botao-destaque border-none rounded-lg cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover"
                        >
                            Tentar novamente
                        </button>
                    </div>
                </main>
            </body>
        </html>
    );
}
