import Link from "next/link";

import { PaginaConteudo } from "@/components/PaginaConteudo";
import { PainelCartao } from "@/components/PainelCartao";

export default function PaginaNaoEncontrada() {
    return (
        <PaginaConteudo>
            <PainelCartao className="mx-auto max-w-[560px] text-center">
                <p className="inline-block mb-3 px-3 py-1 text-[0.8rem] font-bold text-item-menu bg-superficie-quente rounded-full">
                    Erro 404
                </p>
                <h1 className="mb-2 text-[1.5rem] text-texto-item">
                    Página não encontrada
                </h1>
                <p className="mb-6 text-[0.9rem] leading-[1.5] text-texto-suave">
                    O endereço que você acessou não existe ou foi removido. Volte para a loja para
                    continuar navegando.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                    <Link
                        href="/"
                        className="inline-block px-5 py-2.5 text-[0.85rem] font-semibold text-white bg-botao-destaque rounded-lg no-underline [transition:background-color_0.2s] hover:bg-destaque-hover"
                    >
                        Ir para a página inicial
                    </Link>
                    <Link
                        href="/produto"
                        className="inline-block px-5 py-2.5 text-[0.85rem] font-semibold text-texto-item bg-white [border:var(--bordaPadrao)] rounded-lg no-underline hover:bg-superficie-quente"
                    >
                        Ver produtos
                    </Link>
                </div>
            </PainelCartao>
        </PaginaConteudo>
    );
}
