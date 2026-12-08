"use client";

import { useState } from "react";

import { BotaoCheckout } from "@/components/BotaoCheckout";
import { PainelCartao } from "@/components/PainelCartao";
import { TituloSecao } from "@/components/TituloSecao";
import {
    validarCupomParaCarrinho,
    type DadosCupomAplicado,
} from "@/lib/acoes/cupom";
import {
    consultarFretePorCep,
    type DadosFreteConsultado,
} from "@/lib/acoes/frete";
import {
    calcularDescontoCupomEmCentavos,
    normalizarCodigoCupom,
} from "@/lib/utils/cupom";
import { formatarValor } from "@/lib/utils/formatar";
import {
    calcularFreteEmCentavos,
    calcularValorRestanteParaFreteGratis,
    formatarCep,
} from "@/lib/utils/frete";

interface ResumoCarrinhoProps {
    totalItens: number;
    totalValor: number;
}

export const ResumoCarrinho = ({ totalItens, totalValor }: ResumoCarrinhoProps) => {
    const [cepDigitado, setCepDigitado] = useState("");
    const [freteConsultado, setFreteConsultado] = useState<DadosFreteConsultado | null>(null);
    const [erroCep, setErroCep] = useState<string | null>(null);
    const [consultandoCep, setConsultandoCep] = useState(false);

    const [codigoCupomDigitado, setCodigoCupomDigitado] = useState("");
    const [cupomAplicado, setCupomAplicado] = useState<DadosCupomAplicado | null>(null);
    const [erroCupom, setErroCupom] = useState<string | null>(null);
    const [validandoCupom, setValidandoCupom] = useState(false);

    const cupomAtivo =
        totalItens > 0 &&
        cupomAplicado !== null &&
        totalValor >= cupomAplicado.valorMinimoCentavos;

    const cupomAbaixoDoMinimo =
        totalItens > 0 &&
        cupomAplicado !== null &&
        totalValor < cupomAplicado.valorMinimoCentavos;

    const descontoCupomCentavos = cupomAtivo
        ? calcularDescontoCupomEmCentavos(totalValor, cupomAplicado.descontoPercentual)
        : 0;

    const subtotalComCupomCentavos = totalValor - descontoCupomCentavos;

    const temFreteAtivo = totalItens > 0 && freteConsultado !== null;
    const valorRestanteFreteGratis =
        calcularValorRestanteParaFreteGratis(subtotalComCupomCentavos);
    const freteEfetivoCentavos = temFreteAtivo
        ? calcularFreteEmCentavos(subtotalComCupomCentavos, freteConsultado.freteBaseCentavos)
        : 0;
    const totalComFreteCentavos = subtotalComCupomCentavos + freteEfetivoCentavos;

    async function aoConsultarCep(evento: React.SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();
        if (consultandoCep || totalItens === 0) return;

        setErroCep(null);
        setConsultandoCep(true);

        try {
            const resultado = await consultarFretePorCep(cepDigitado);

            if (!resultado.sucesso) {
                setFreteConsultado(null);
                setErroCep(resultado.erro);
                return;
            }

            setFreteConsultado(resultado.dados);
        } catch {
            setFreteConsultado(null);
            setErroCep("Não foi possível consultar o CEP agora. Tente novamente em instantes.");
        } finally {
            setConsultandoCep(false);
        }
    }

    function aoAlterarCep(valor: string) {
        setCepDigitado(formatarCep(valor));
        setErroCep(null);
        if (freteConsultado) {
            setFreteConsultado(null);
        }
    }

    async function aoAplicarCupom(evento: React.SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();
        if (validandoCupom || totalItens === 0) return;

        setErroCupom(null);
        setValidandoCupom(true);

        try {
            const resultado = await validarCupomParaCarrinho(codigoCupomDigitado, totalValor);

            if (!resultado.sucesso) {
                setCupomAplicado(null);
                setErroCupom(resultado.erro);
                return;
            }

            setCupomAplicado(resultado.dados);
            setCodigoCupomDigitado(resultado.dados.codigo);
        } catch {
            setCupomAplicado(null);
            setErroCupom("Não foi possível validar o cupom agora. Tente novamente em instantes.");
        } finally {
            setValidandoCupom(false);
        }
    }

    function aoRemoverCupom() {
        setCupomAplicado(null);
        setCodigoCupomDigitado("");
        setErroCupom(null);
    }

    return (
        <aside>
            <PainelCartao>
                <TituloSecao className="justify-between">Resumo</TituloSecao>

                {totalItens > 0 && (
                    <>
                        <div className="mb-4 pb-4 [border-bottom:var(--bordaPadrao)]">
                            <form onSubmit={aoConsultarCep} noValidate className="flex flex-col gap-2">
                                <label
                                    htmlFor="cep-frete"
                                    className="text-[0.85rem] font-semibold text-texto-item"
                                >
                                    Calcular frete
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        id="cep-frete"
                                        type="text"
                                        inputMode="numeric"
                                        placeholder="00000-000"
                                        maxLength={9}
                                        value={cepDigitado}
                                        onChange={(evento) => aoAlterarCep(evento.target.value)}
                                        className="flex-1 min-w-0 px-3 py-2 text-[0.9rem] font-[inherit] text-texto-item bg-white [border:var(--bordaPadrao)] rounded-lg focus:outline-none focus:border-botao-destaque focus:shadow-foco"
                                    />
                                    <button
                                        type="submit"
                                        disabled={consultandoCep}
                                        className="px-3.5 py-2 text-[0.85rem] font-semibold font-[inherit] text-white bg-item-menu border-none rounded-lg cursor-pointer [transition:background-color_0.2s] hover:bg-botao-destaque disabled:opacity-60 disabled:cursor-not-allowed"
                                    >
                                        {consultandoCep ? "Consultando..." : "Calcular"}
                                    </button>
                                </div>
                            </form>

                            {erroCep && (
                                <p role="alert" className="mt-2 text-[0.8rem] text-[#b91c1c]">
                                    {erroCep}
                                </p>
                            )}

                            {freteConsultado && (
                                <div className="mt-2.5 p-2.5 text-[0.8rem] bg-superficie-quente rounded-lg text-texto-item">
                                    <div className="font-semibold">
                                        {freteConsultado.cidade} - {freteConsultado.uf} ({freteConsultado.regiao})
                                    </div>
                                    <div className="text-texto-suave">
                                        Prazo estimado: {freteConsultado.prazoTexto}
                                    </div>
                                </div>
                            )}

                            <p
                                className={`mt-2.5 text-[0.8rem] ${
                                    valorRestanteFreteGratis === 0
                                        ? "font-semibold text-[#166534]"
                                        : "text-texto-suave"
                                }`}
                            >
                                {valorRestanteFreteGratis === 0
                                    ? "Você ganhou frete grátis neste pedido!"
                                    : `Faltam ${formatarValor(valorRestanteFreteGratis / 100)} para frete grátis`}
                            </p>
                        </div>

                        <div className="mb-4 pb-4 [border-bottom:var(--bordaPadrao)]">
                            <form onSubmit={aoAplicarCupom} noValidate className="flex flex-col gap-2">
                                <label
                                    htmlFor="cupom-desconto"
                                    className="text-[0.85rem] font-semibold text-texto-item"
                                >
                                    Cupom de desconto
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        id="cupom-desconto"
                                        type="text"
                                        placeholder="Digite o código"
                                        maxLength={30}
                                        value={codigoCupomDigitado}
                                        onChange={(evento) => {
                                            setCodigoCupomDigitado(
                                                normalizarCodigoCupom(evento.target.value)
                                            );
                                            setErroCupom(null);
                                        }}
                                        className="flex-1 min-w-0 px-3 py-2 text-[0.9rem] font-[inherit] text-texto-item bg-white [border:var(--bordaPadrao)] rounded-lg focus:outline-none focus:border-botao-destaque focus:shadow-foco"
                                    />
                                    <button
                                        type="submit"
                                        disabled={validandoCupom}
                                        className="px-3.5 py-2 text-[0.85rem] font-semibold font-[inherit] text-white bg-item-menu border-none rounded-lg cursor-pointer [transition:background-color_0.2s] hover:bg-botao-destaque disabled:opacity-60 disabled:cursor-not-allowed"
                                    >
                                        {validandoCupom ? "Validando..." : "Aplicar"}
                                    </button>
                                </div>
                            </form>

                            {erroCupom && (
                                <p role="alert" className="mt-2 text-[0.8rem] text-[#b91c1c]">
                                    {erroCupom}
                                </p>
                            )}

                            {cupomAplicado && (
                                <div className="mt-2.5 flex items-center justify-between gap-2 p-2.5 text-[0.8rem] bg-superficie-quente rounded-lg text-texto-item">
                                    <div>
                                        <span className="font-semibold">
                                            {cupomAplicado.codigo} ({cupomAplicado.descontoPercentual}% off)
                                        </span>
                                        {cupomAbaixoDoMinimo && (
                                            <p className="mt-0.5 text-[#b91c1c]">
                                                Válido a partir de{" "}
                                                {formatarValor(
                                                    cupomAplicado.valorMinimoCentavos / 100
                                                )}
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={aoRemoverCupom}
                                        className="text-[0.8rem] font-semibold text-botao-destaque bg-transparent border-none cursor-pointer hover:underline"
                                    >
                                        Remover
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}

                <div className="flex flex-col gap-2.5 text-[0.85rem]">
                    <div className="flex justify-between text-texto-suave">
                        <span>Subtotal ({totalItens})</span>
                        <span>{formatarValor(totalValor / 100)}</span>
                    </div>
                    {cupomAtivo && descontoCupomCentavos > 0 && (
                        <div className="flex justify-between font-semibold text-[#166534]">
                            <span>Cupom ({cupomAplicado.codigo})</span>
                            <span>-{formatarValor(descontoCupomCentavos / 100)}</span>
                        </div>
                    )}
                    <div className="flex justify-between text-texto-suave">
                        <span>Frete</span>
                        {!temFreteAtivo ? (
                            <span>{totalItens === 0 ? "—" : "Informe o CEP"}</span>
                        ) : freteEfetivoCentavos === 0 ? (
                            <span className="font-semibold text-[#166534]">Grátis</span>
                        ) : (
                            <span>{formatarValor(freteEfetivoCentavos / 100)}</span>
                        )}
                    </div>
                    <div className="flex justify-between mt-1 pt-3 text-[1.1rem] font-bold text-texto-suave [border-top:var(--bordaPadrao)]">
                        <span>Total</span>
                        <span className="text-texto-item">
                            {formatarValor(totalComFreteCentavos / 100)}
                        </span>
                    </div>
                </div>
                <BotaoCheckout
                    cep={temFreteAtivo ? freteConsultado.cep : ""}
                    codigoCupom={cupomAtivo ? cupomAplicado.codigo : ""}
                    className="flex justify-center items-center gap-2 mt-5 p-[15px] w-full text-[1rem] font-bold font-[inherit] text-white bg-checkout border-none rounded-[10px] shadow-[0_4px_12px_rgba(194,65,12,0.25)] no-underline cursor-pointer [transition:background-color_0.2s] hover:bg-destaque-hover disabled:opacity-60 disabled:cursor-not-allowed"
                />
            </PainelCartao>
        </aside>
    );
};
