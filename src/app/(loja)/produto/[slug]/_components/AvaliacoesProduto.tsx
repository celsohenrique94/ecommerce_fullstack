"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { faStar as faStarRegular } from "@fortawesome/free-regular-svg-icons";
import {
    faStar as faStarSolid,
    faStarHalfStroke,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { Botao } from "@/components/Botao";
import { BotaoSubmit } from "@/components/BotaoSubmit";
import { CLASSES_MENSAGEM_ERRO_FORMULARIO } from "@/components/classes-formulario";
import { TituloSecao } from "@/components/TituloSecao";
import { criarAvaliacao } from "@/lib/acoes/avaliacao";
import { formatarData } from "@/lib/utils/formatar";

interface AvaliacaoExibida {
    id: number;
    nota: number;
    comentario: string | null;
    criadoEm: Date | string;
    nomeAutor: string;
}

interface AvaliacoesProdutoProps {
    produtoId: number;
    avaliacoes: AvaliacaoExibida[];
    mediaDasNotas: number | null;
    totalDeAvaliacoes: number;
    usuarioPodeAvaliar: boolean;
    mensagemCarregamento?: string | null;
}

const NOTAS_POSSIVEIS = [1, 2, 3, 4, 5] as const;

const ROTULOS_NOTA: Record<number, string> = {
    1: "Ruim",
    2: "Regular",
    3: "Bom",
    4: "Muito bom",
    5: "Excelente",
};

function formatarNota(nota: number): string {
    return nota.toLocaleString("pt-BR", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    });
}

function EstrelasExibicao({
    nota,
    tamanho = "md",
}: {
    nota: number;
    tamanho?: "sm" | "md";
}) {
    const classeTamanho = tamanho === "sm" ? "text-[0.95rem]" : "text-[1.15rem]";

    return (
        <span
            role="img"
            aria-label={`Nota ${formatarNota(nota)} de 5`}
            className={`inline-flex items-center gap-0.5 ${classeTamanho}`}
        >
            {NOTAS_POSSIVEIS.map((posicao) => {
                const diferenca = nota - (posicao - 1);
                const icone =
                    diferenca >= 0.75
                        ? faStarSolid
                        : diferenca >= 0.25
                        ? faStarHalfStroke
                        : faStarRegular;
                const preenchida = diferenca >= 0.25;

                return (
                    <FontAwesomeIcon
                        key={posicao}
                        icon={icone}
                        aria-hidden="true"
                        className={preenchida ? "text-[#f59e0b]" : "text-borda"}
                    />
                );
            })}
        </span>
    );
}

export function AvaliacoesProduto({
    produtoId,
    avaliacoes,
    mediaDasNotas,
    totalDeAvaliacoes,
    usuarioPodeAvaliar,
    mensagemCarregamento = null,
}: AvaliacoesProdutoProps) {
    const router = useRouter();
    const [formularioAberto, setFormularioAberto] = useState(false);
    const [notaSelecionada, setNotaSelecionada] = useState(0);
    const [notaEmFoco, setNotaEmFoco] = useState<number | null>(null);
    const [comentario, setComentario] = useState("");
    const [mensagemErro, setMensagemErro] = useState<string | null>(null);
    const [estaEnviando, setEstaEnviando] = useState(false);

    function fecharFormulario() {
        setFormularioAberto(false);
        setNotaSelecionada(0);
        setNotaEmFoco(null);
        setComentario("");
        setMensagemErro(null);
    }

    async function aoEnviarAvaliacao(evento: React.SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();
        setMensagemErro(null);

        if (notaSelecionada < 1 || notaSelecionada > 5) {
            setMensagemErro("Selecione uma nota de 1 a 5.");
            return;
        }

        setEstaEnviando(true);
        try {
            const resultado = await criarAvaliacao({
                produtoId,
                nota: notaSelecionada,
                comentario,
            });

            if (!resultado.sucesso) {
                setMensagemErro(resultado.erro);
                return;
            }

            fecharFormulario();
            router.refresh();
        } catch {
            setMensagemErro("Não foi possível salvar sua avaliação. Tente novamente.");
        } finally {
            setEstaEnviando(false);
        }
    }

    const textoMedia =
        mediaDasNotas === null
            ? "Sem avaliações ainda"
            : `${formatarNota(mediaDasNotas)} de 5`;

    const textoQuantidade =
        totalDeAvaliacoes === 1 ? "1 avaliação" : `${totalDeAvaliacoes} avaliações`;

    const notaExibidaNoSeletor = notaEmFoco ?? notaSelecionada;

    return (
        <section className="mt-6 [border-top:var(--bordaPadrao)] pt-6">
            <TituloSecao>Avaliações</TituloSecao>

            <div className="mb-4 flex flex-col gap-3 min-[700px]:flex-row min-[700px]:items-center min-[700px]:justify-between">
                <div className="flex flex-wrap items-center gap-2.5 text-texto-item">
                    {mediaDasNotas !== null && <EstrelasExibicao nota={mediaDasNotas} />}
                    <span className="text-[1.4rem] font-bold">{textoMedia}</span>
                    <span className="text-[0.9rem] text-texto-suave">({textoQuantidade})</span>
                </div>

                {usuarioPodeAvaliar && !formularioAberto && (
                    <Botao
                        className="self-start rounded-full border-0 bg-botao-destaque px-5 py-2.5 font-semibold font-[inherit] text-white cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover"
                        label="Abrir formulário de avaliação"
                        onClick={() => setFormularioAberto(true)}
                        conteudo="Avaliar produto"
                    />
                )}
            </div>

            {mensagemCarregamento && (
                <p className="mb-4 text-[0.9rem] text-texto-suave" role="status">
                    {mensagemCarregamento}
                </p>
            )}

            {usuarioPodeAvaliar && formularioAberto && (
                <form
                    onSubmit={aoEnviarAvaliacao}
                    noValidate
                    className="mb-6 flex flex-col gap-4 rounded-xl border border-borda bg-white p-4"
                >
                    <fieldset className="flex flex-col gap-2 border-none p-0">
                        <legend className="text-[0.95rem] font-semibold text-texto-item">
                            Sua nota (obrigatória)
                        </legend>
                        <div className="flex flex-wrap items-center gap-3">
                            <div
                                role="radiogroup"
                                aria-label="Nota de 1 a 5 estrelas"
                                className="inline-flex items-center gap-1"
                                onMouseLeave={() => setNotaEmFoco(null)}
                            >
                                {NOTAS_POSSIVEIS.map((nota) => {
                                    const selecionada = notaSelecionada === nota;
                                    const acesa = nota <= notaExibidaNoSeletor;
                                    return (
                                        <button
                                            key={nota}
                                            type="button"
                                            role="radio"
                                            aria-checked={selecionada}
                                            aria-label={`${nota} ${nota === 1 ? "estrela" : "estrelas"}`}
                                            onMouseEnter={() => setNotaEmFoco(nota)}
                                            onFocus={() => setNotaEmFoco(nota)}
                                            onBlur={() => setNotaEmFoco(null)}
                                            onClick={() => setNotaSelecionada(nota)}
                                            className="inline-flex items-center justify-center w-10 h-10 border-0 bg-transparent rounded-full cursor-pointer text-[1.6rem] [transition:transform_0.15s] hover:scale-110 focus:outline-none focus-visible:shadow-foco"
                                        >
                                            <FontAwesomeIcon
                                                icon={acesa ? faStarSolid : faStarRegular}
                                                aria-hidden="true"
                                                className={
                                                    acesa
                                                        ? "text-[#f59e0b]"
                                                        : "text-borda hover:text-[#f59e0b]"
                                                }
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                            <span className="text-[0.9rem] font-medium text-texto-suave">
                                {notaExibidaNoSeletor > 0
                                    ? `${notaExibidaNoSeletor} de 5 — ${ROTULOS_NOTA[notaExibidaNoSeletor]}`
                                    : "Toque nas estrelas para avaliar"}
                            </span>
                        </div>
                    </fieldset>

                    <label
                        className="flex flex-col gap-2 text-[0.95rem] font-semibold text-texto-item"
                        htmlFor="comentario-avaliacao"
                    >
                        Comentário (opcional)
                        <textarea
                            id="comentario-avaliacao"
                            className="h-[110px] resize-none rounded-lg border border-borda p-3 font-[inherit] text-[0.95rem] font-normal text-texto-item focus:outline-none focus:border-botao-destaque focus:shadow-foco"
                            maxLength={1000}
                            value={comentario}
                            onChange={(evento) => setComentario(evento.target.value)}
                            placeholder="Conte como foi sua experiência com o produto (opcional)"
                        />
                    </label>

                    {mensagemErro && (
                        <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                            {mensagemErro}
                        </p>
                    )}

                    <div className="flex flex-wrap gap-3">
                        <BotaoSubmit
                            className="rounded-full border-0 bg-botao-destaque px-5 py-2.5 font-semibold font-[inherit] text-white cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover disabled:opacity-60 disabled:cursor-not-allowed"
                            label="Enviar avaliação"
                            disabled={estaEnviando}
                            conteudo={estaEnviando ? "Enviando..." : "Enviar avaliação"}
                        />
                        <Botao
                            className="rounded-full border border-borda bg-white px-5 py-2.5 font-semibold font-[inherit] text-texto-item cursor-pointer [transition:background-color_0.2s] hover:bg-superficie-quente disabled:opacity-60 disabled:cursor-not-allowed"
                            label="Cancelar avaliação"
                            onClick={fecharFormulario}
                            disabled={estaEnviando}
                            conteudo="Cancelar"
                        />
                    </div>
                </form>
            )}

            {avaliacoes.length === 0 ? (
                <p className="text-[0.95rem] text-texto-suave">
                    Este produto ainda não tem avaliações.
                </p>
            ) : (
                <ul className="flex flex-col gap-4 list-none p-0">
                    {avaliacoes.map((avaliacao) => (
                        <li
                            key={avaliacao.id}
                            className="rounded-xl border border-borda bg-white p-4"
                        >
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <span className="font-semibold text-texto-item">
                                        {avaliacao.nomeAutor}
                                    </span>
                                    <EstrelasExibicao nota={avaliacao.nota} tamanho="sm" />
                                </div>
                                <span className="text-[0.8rem] text-texto-suave">
                                    {formatarData(new Date(avaliacao.criadoEm))}
                                </span>
                            </div>
                            {avaliacao.comentario && (
                                <p className="text-[0.95rem] leading-[1.6] text-texto-item">
                                    {avaliacao.comentario}
                                </p>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
