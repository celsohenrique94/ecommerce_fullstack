"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
    CLASSES_BOTAO_CADASTRO,
    CLASSES_FORMULARIO_ADMIN,
    CLASSES_PAINEL_BOTOES_ADMIN,
} from "@/app/(loja)/admin/_components/classes-admin";
import { CLASSES_CAMPO_PADRAO } from "@/app/(loja)/admin/_components/classes-campo-formulario";
import { Botao } from "@/components/Botao";
import { BotaoSubmit } from "@/components/BotaoSubmit";
import { CampoInput } from "@/components/CampoInput";
import { CLASSES_MENSAGEM_ERRO_FORMULARIO } from "@/components/classes-formulario";
import { inserirCupomNoBanco } from "@/lib/acoes/adicionar-cupom";
import {
    codigoCupomEhValido,
    descontoCupomEhValido,
    MENSAGEM_CODIGO_CUPOM_INVALIDO,
    MENSAGEM_DESCONTO_CUPOM_INVALIDO,
    MENSAGEM_VALOR_MINIMO_CUPOM_INVALIDO,
    valorMinimoCupomEhValido,
} from "@/lib/utils/cupom";

export function InserirDadosCupom() {
    const router = useRouter();

    const [codigoCupom, setCodigoCupom] = useState("");
    const [descontoPercentual, setDescontoPercentual] = useState("");
    const [valorMinimoCentavos, setValorMinimoCentavos] = useState("0");
    const [validoAte, setValidoAte] = useState("");

    const [tentouEnviar, setTentouEnviar] = useState(false);
    const [erroServidor, setErroServidor] = useState<{ campo?: string; mensagem: string } | null>(
        null
    );
    const [estaEnviando, setEstaEnviando] = useState(false);

    const codigoValido = codigoCupomEhValido(codigoCupom);
    const descontoValido =
        descontoPercentual.trim() !== "" &&
        descontoCupomEhValido(Number(descontoPercentual));
    const valorMinimoValido =
        valorMinimoCentavos.trim() !== "" &&
        valorMinimoCupomEhValido(Number(valorMinimoCentavos));

    async function aoEnviarFormulario(evento: React.SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();
        setTentouEnviar(true);
        setErroServidor(null);

        if (!codigoValido || !descontoValido || !valorMinimoValido) {
            return;
        }

        setEstaEnviando(true);

        try {
            const resposta = await inserirCupomNoBanco({
                novoCupom: {
                    codigo: codigoCupom,
                    desconto_percentual: Number(descontoPercentual),
                    valor_minimo_centavos: Number(valorMinimoCentavos),
                    valido_ate: validoAte.trim() || null,
                },
            });

            if (!resposta.sucesso) {
                setErroServidor({
                    campo: "campo" in resposta ? resposta.campo : undefined,
                    mensagem: resposta.erro || "Erro ao cadastrar cupom.",
                });
                return;
            }

            router.push("/admin");
        } catch {
            setErroServidor({
                mensagem: "Não foi possível cadastrar o cupom. Tente novamente.",
            });
        } finally {
            setEstaEnviando(false);
        }
    }

    function obterErroCampo(campo: string, erroLocal: string) {
        if (erroServidor?.campo === campo) {
            return erroServidor.mensagem;
        }

        return tentouEnviar ? erroLocal : "";
    }

    const erroGeral = erroServidor && !erroServidor.campo ? erroServidor.mensagem : "";

    return (
        <form onSubmit={aoEnviarFormulario} noValidate className={CLASSES_FORMULARIO_ADMIN}>
            <CampoInput
                infoInput={{ label: "Código (Ex: BEMVINDO10)", id: "codigo", type: "text" }}
                classes={CLASSES_CAMPO_PADRAO}
                value={codigoCupom}
                onChange={setCodigoCupom}
                msgErro={obterErroCampo("codigo", codigoValido ? "" : MENSAGEM_CODIGO_CUPOM_INVALIDO)}
            />

            <CampoInput
                infoInput={{ label: "Desconto (%) — 1 a 20", id: "desconto_percentual", type: "number" }}
                classes={CLASSES_CAMPO_PADRAO}
                value={descontoPercentual}
                onChange={setDescontoPercentual}
                msgErro={obterErroCampo(
                    "desconto_percentual",
                    descontoValido ? "" : MENSAGEM_DESCONTO_CUPOM_INVALIDO
                )}
            />

            <CampoInput
                infoInput={{
                    label: "Valor mínimo da compra (em centavos, 0 = sem mínimo)",
                    id: "valor_minimo_centavos",
                    type: "number",
                }}
                classes={CLASSES_CAMPO_PADRAO}
                value={valorMinimoCentavos}
                onChange={setValorMinimoCentavos}
                msgErro={obterErroCampo(
                    "valor_minimo_centavos",
                    valorMinimoValido ? "" : MENSAGEM_VALOR_MINIMO_CUPOM_INVALIDO
                )}
            />

            <CampoInput
                infoInput={{
                    label: "Válido até (opcional)",
                    id: "valido_ate",
                    type: "date",
                    obrigatorio: false,
                }}
                classes={CLASSES_CAMPO_PADRAO}
                value={validoAte}
                onChange={setValidoAte}
                msgErro={erroServidor?.campo === "valido_ate" ? erroServidor.mensagem : ""}
            />

            {erroGeral && (
                <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                    {erroGeral}
                </p>
            )}

            <div className={CLASSES_PAINEL_BOTOES_ADMIN}>
                <BotaoSubmit
                    className={CLASSES_BOTAO_CADASTRO}
                    label="Cadastrar novo cupom"
                    disabled={estaEnviando}
                    conteudo={estaEnviando ? "Salvando..." : "Cadastrar Cupom"}
                />
                <Botao
                    className={CLASSES_BOTAO_CADASTRO}
                    conteudo="Voltar"
                    onClick={() => router.push("/admin")}
                />
            </div>
        </form>
    );
}
