"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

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

function formatarNota(nota: number): string {
    return nota.toLocaleString("pt-BR", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    });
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
    const [comentario, setComentario] = useState("");
    const [mensagemErro, setMensagemErro] = useState<string | null>(null);
    const [estaEnviando, setEstaEnviando] = useState(false);

    function fecharFormulario() {
        setFormularioAberto(false);
        setNotaSelecionada(0);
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

    return (
        <section className="mt-6 [border-top:var(--bordaPadrao)] pt-6">
            <TituloSecao>Avaliações</TituloSecao>

            <div className="mb-4 flex flex-col gap-3 min-[700px]:flex-row min-[700px]:items-center min-[700px]:justify-between">
                <div className="flex items-baseline gap-2 text-texto-item">
                    <span className="text-[1.4rem] font-bold">{textoMedia}</span>
                    <span className="text-[0.9rem] text-texto-suave">({textoQuantidade})</span>
                </div>

                {usuarioPodeAvaliar && !formularioAberto && (
                    <Botao
                        className="self-start rounded-[5px] border border-botao-destaque bg-botao-destaque px-4 py-2 font-[inherit] text-white cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover"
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
                    className="mb-6 flex flex-col gap-4 rounded-[10px] border border-[#eae1d6] bg-white p-4"
                >
                    <fieldset className="flex flex-col gap-2 border-none p-0">
                        <legend className="text-[0.95rem] font-semibold text-texto-item">Sua nota (obrigatória)</legend>
                        <div className="flex flex-wrap gap-2">
                            {NOTAS_POSSIVEIS.map((nota) => {
                                const notaSelecionadaAtualmente = notaSelecionada === nota;
                                return (
                                    <label
                                        key={nota}
                                        className={`cursor-pointer rounded-full border px-3 py-1 text-[0.9rem] ${notaSelecionadaAtualmente ? "border-botao-destaque bg-superficie-quente text-texto-item font-semibold" : "border-[#eae1d6] bg-white text-texto-suave"}`}
                                    >
                                        <input
                                            className="sr-only"
                                            type="radio"
                                            name="nota-avaliacao"
                                            value={nota}
                                            checked={notaSelecionadaAtualmente}
                                            onChange={() => setNotaSelecionada(nota)}
                                        />
                                        {nota} {nota === 1 ? "estrela" : "estrelas"}
                                    </label>
                                );
                            })}
                        </div>
                    </fieldset>

                    <label className="flex flex-col gap-2 text-[0.95rem] font-semibold text-texto-item" htmlFor="comentario-avaliacao">
                        Comentário (opcional)
                        <textarea
                            id="comentario-avaliacao"
                            className="min-h-[110px] rounded-[8px] border border-[#eae1d6] p-3 font-[inherit] text-[0.95rem] font-normal text-texto-item"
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
                            className="rounded-[5px] border border-botao-destaque bg-botao-destaque px-4 py-2 font-[inherit] text-white cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover disabled:opacity-60 disabled:cursor-not-allowed"
                            label="Enviar avaliação"
                            disabled={estaEnviando}
                            conteudo={estaEnviando ? "Enviando..." : "Enviar avaliação"}
                        />
                        <Botao
                            className="rounded-[5px] border border-[#d6c9bc] bg-white px-4 py-2 font-[inherit] text-texto-item cursor-pointer [transition:background-color_0.2s] hover:bg-superficie-quente disabled:opacity-60 disabled:cursor-not-allowed"
                            label="Cancelar avaliação"
                            onClick={fecharFormulario}
                            disabled={estaEnviando}
                            conteudo="Cancelar"
                        />
                    </div>
                </form>
            )}

            {avaliacoes.length === 0 ? (
                <p className="text-[0.95rem] text-texto-suave">Este produto ainda não tem avaliações.</p>
            ) : (
                <ul className="flex flex-col gap-4 list-none p-0">
                    {avaliacoes.map((avaliacao) => (
                        <li key={avaliacao.id} className="rounded-[10px] border border-[#eae1d6] bg-white p-4">
                            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                                <div className="flex flex-wrap items-baseline gap-2">
                                    <span className="font-semibold text-texto-item">{avaliacao.nomeAutor}</span>
                                    <span className="text-[0.9rem] text-texto-suave">Nota {avaliacao.nota}/5</span>
                                </div>
                                <span className="text-[0.8rem] text-texto-suave">{formatarData(new Date(avaliacao.criadoEm))}</span>
                            </div>
                            {avaliacao.comentario && (
                                <p className="text-[0.95rem] leading-[1.6] text-texto-item">{avaliacao.comentario}</p>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
