"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";

import { faMagnifyingGlass, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { filtrarEOrdenarProdutos } from "@/lib/utils/busca-produtos";
import { formatarValor } from "@/lib/utils/formatar";
import { calcularPrecoComDesconto, temDesconto } from "@/lib/utils/preco";

const MINIMO_CARACTERES_SUGESTAO = 2;
const LIMITE_SUGESTOES = 5;

export interface ProdutoSugestaoBusca {
    id: number;
    nome: string;
    descricao: string;
    slug: string;
    url_imagem: string;
    preco_centavos: number;
    desconto_percentual: number;
    categoria_id: number;
}

export interface CategoriaSugestaoBusca {
    id: number;
    nome: string;
}

interface CampoBuscaInicialProps {
    produtos: ProdutoSugestaoBusca[];
    categorias: CategoriaSugestaoBusca[];
}

export function CampoBuscaInicial({ produtos, categorias }: CampoBuscaInicialProps) {
    const router = useRouter();
    const containerRef = useRef<HTMLDivElement>(null);

    const [termo, setTermo] = useState("");
    const [sugestoesAbertas, setSugestoesAbertas] = useState(false);

    const categoriasPorId = useMemo(
        () => new Map(categorias.map((categoria) => [categoria.id, categoria.nome])),
        [categorias]
    );

    const termoLimpo = termo.trim();
    const deveMostrarSugestoes =
        sugestoesAbertas &&
        produtos.length > 0 &&
        termoLimpo.length >= MINIMO_CARACTERES_SUGESTAO;

    const resultados = useMemo(() => {
        if (!deveMostrarSugestoes) return [];
        return filtrarEOrdenarProdutos(produtos, {
            termoBusca: termoLimpo,
            categoriasPorId,
        });
    }, [deveMostrarSugestoes, produtos, termoLimpo, categoriasPorId]);

    const sugestoesExibidas = resultados.slice(0, LIMITE_SUGESTOES);

    useEffect(() => {
        function aoClicarFora(evento: MouseEvent) {
            if (
                containerRef.current &&
                !containerRef.current.contains(evento.target as Node)
            ) {
                setSugestoesAbertas(false);
            }
        }

        document.addEventListener("mousedown", aoClicarFora);
        return () => document.removeEventListener("mousedown", aoClicarFora);
    }, []);

    function aoEnviarBusca(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setSugestoesAbertas(false);

        if (!termoLimpo) {
            router.push("/produto");
            return;
        }

        router.push(`/produto?busca=${encodeURIComponent(termoLimpo)}`);
    }

    const urlTodosResultados = `/produto?busca=${encodeURIComponent(termoLimpo)}`;

    return (
        <section
            aria-label="Pesquisar produtos na loja"
            className="px-2.5 pt-4 md:px-4 md:pt-5 mx-auto w-full max-w-[700px]"
        >
            <div ref={containerRef} className="relative">
                <form
                    onSubmit={aoEnviarBusca}
                    className="flex items-center gap-2 p-1.5 bg-cabecalho [border:var(--bordaPadrao)] rounded-xl shadow-cartao focus-within:border-botao-destaque focus-within:shadow-foco"
                >
                    <div className="relative flex-1 min-w-0">
                        <FontAwesomeIcon
                            icon={faMagnifyingGlass}
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[0.95rem] text-texto-suave"
                        />
                        <input
                            type="search"
                            aria-label="Buscar produtos na loja"
                            value={termo}
                            onFocus={() => setSugestoesAbertas(true)}
                            onChange={(evento) => {
                                setTermo(evento.target.value);
                                setSugestoesAbertas(true);
                            }}
                            onKeyDown={(evento) => {
                                if (evento.key === "Escape") {
                                    setSugestoesAbertas(false);
                                }
                            }}
                            placeholder="O que o seu pet precisa hoje?"
                            className="w-full min-h-10 pl-9 pr-8 py-2 bg-transparent border-0 text-[15px] font-[inherit] text-texto-item placeholder:text-texto-suave/80 focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                        />
                        {termo.length > 0 && (
                            <button
                                type="button"
                                aria-label="Limpar busca"
                                onClick={() => {
                                    setTermo("");
                                    setSugestoesAbertas(false);
                                }}
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full border-0 bg-transparent text-texto-suave cursor-pointer hover:bg-superficie-quente hover:text-texto-item"
                            >
                                <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    <button
                        type="submit"
                        className="shrink-0 px-4 py-2.5 text-[0.9rem] font-semibold font-[inherit] text-white bg-botao-destaque border-0 rounded-lg cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover"
                    >
                        Buscar
                    </button>
                </form>

                {deveMostrarSugestoes && (
                    <div
                        role="region"
                        aria-label="Sugestões de produtos"
                        className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-cabecalho [border:var(--bordaPadrao)] rounded-xl shadow-menu overflow-hidden"
                    >
                        {sugestoesExibidas.length === 0 ? (
                            <div className="p-4 text-center">
                                <p className="text-[0.9rem] text-texto-suave">
                                    Nenhum produto encontrado para &ldquo;{termoLimpo}&rdquo;.
                                </p>
                            </div>
                        ) : (
                            <>
                                <ul className="list-none divide-y divide-borda/50">
                                    {sugestoesExibidas.map((produto) => {
                                        const precoFinalCentavos = calcularPrecoComDesconto(
                                            produto.preco_centavos,
                                            produto.desconto_percentual
                                        );
                                        const produtoEmPromocao = temDesconto(
                                            produto.desconto_percentual
                                        );

                                        return (
                                            <li key={produto.id}>
                                                <Link
                                                    href={`/produto/${produto.slug}`}
                                                    onClick={() => setSugestoesAbertas(false)}
                                                    className="flex items-center gap-3 px-3.5 py-2.5 text-texto-item no-underline hover:bg-superficie-quente [transition:background-color_0.15s]"
                                                >
                                                    <Image
                                                        src={produto.url_imagem}
                                                        alt={produto.nome}
                                                        width={48}
                                                        height={48}
                                                        className="w-12 h-12 rounded-md object-cover border border-borda shrink-0 bg-white"
                                                    />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-[0.9rem] font-semibold text-texto-item truncate">
                                                            {produto.nome}
                                                        </p>
                                                        <div className="flex items-center gap-2 mt-0.5">
                                                            <span className="text-[0.85rem] font-bold text-texto-item">
                                                                {formatarValor(
                                                                    precoFinalCentavos / 100
                                                                )}
                                                            </span>
                                                            {produtoEmPromocao && (
                                                                <span className="inline-block px-1.5 py-0.5 text-[0.7rem] leading-none font-bold text-white bg-[#16a34a] rounded-full">
                                                                    -{produto.desconto_percentual}%
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>

                                <Link
                                    href={urlTodosResultados}
                                    onClick={() => setSugestoesAbertas(false)}
                                    className="block px-4 py-2.5 text-center text-[0.85rem] font-semibold text-botao-destaque bg-superficie-quente/60 [border-top:var(--bordaPadrao)] no-underline hover:bg-superficie-quente"
                                >
                                    Ver todos os resultados ({resultados.length})
                                </Link>
                            </>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
