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
import { CampoInputSelect } from "@/components/CampoInputSelect";
import { EditarRegistroCupom } from "@/lib/acoes/editar-cupom";
import {
    codigoCupomEhValido,
    descontoCupomEhValido,
    MENSAGEM_CODIGO_CUPOM_INVALIDO,
    MENSAGEM_DESCONTO_CUPOM_INVALIDO,
    MENSAGEM_VALOR_MINIMO_CUPOM_INVALIDO,
    normalizarCodigoCupom,
    valorMinimoCupomEhValido,
} from "@/lib/utils/cupom";

interface Cupom {
    id: number;
    codigo: string;
    desconto_percentual: number;
    valor_minimo_centavos: number;
    valido_ate: string;
    ativo: boolean;
}

interface AlterarDadosCupomProps {
    cupons: Cupom[];
}

interface ErroFormulario {
    campo?: string;
    mensagem: string;
}

export function AlterarDadosCupom({ cupons }: AlterarDadosCupomProps) {
    const router = useRouter();

    const [cupomSelecionadoId, setCupomSelecionadoId] = useState("");
    const [codigoCupom, setCodigoCupom] = useState("");
    const [descontoPercentual, setDescontoPercentual] = useState("");
    const [valorMinimoCentavos, setValorMinimoCentavos] = useState("0");
    const [validoAte, setValidoAte] = useState("");
    const [situacaoCupom, setSituacaoCupom] = useState("1");
    const [erroFormulario, setErroFormulario] = useState<ErroFormulario | null>(null);
    const [mensagemSucesso, setMensagemSucesso] = useState("");
    const [estaEnviando, setEstaEnviando] = useState(false);

    const cupomSelecionado =
        cupons.find((cupom) => String(cupom.id) === cupomSelecionadoId) ?? null;

    const houveAlteracao =
        cupomSelecionado !== null &&
        (normalizarCodigoCupom(codigoCupom) !== cupomSelecionado.codigo ||
            descontoPercentual.trim() !== String(cupomSelecionado.desconto_percentual) ||
            valorMinimoCentavos.trim() !== String(cupomSelecionado.valor_minimo_centavos) ||
            validoAte.trim() !== cupomSelecionado.valido_ate ||
            (situacaoCupom === "1") !== cupomSelecionado.ativo);

    function aoSelecionarCupom(idEscolhido: string) {
        setCupomSelecionadoId(idEscolhido);
        setErroFormulario(null);
        setMensagemSucesso("");

        const escolhido = cupons.find((cupom) => String(cupom.id) === idEscolhido);
        if (!escolhido) return;

        setCodigoCupom(escolhido.codigo);
        setDescontoPercentual(String(escolhido.desconto_percentual));
        setValorMinimoCentavos(String(escolhido.valor_minimo_centavos));
        setValidoAte(escolhido.valido_ate);
        setSituacaoCupom(escolhido.ativo ? "1" : "0");
    }

    async function aoEnviarFormulario(evento: React.SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();

        if (!cupomSelecionado || !houveAlteracao || estaEnviando) return;

        if (!codigoCupomEhValido(codigoCupom)) {
            setErroFormulario({ campo: "codigo", mensagem: MENSAGEM_CODIGO_CUPOM_INVALIDO });
            setMensagemSucesso("");
            return;
        }

        if (
            descontoPercentual.trim() === "" ||
            !descontoCupomEhValido(Number(descontoPercentual))
        ) {
            setErroFormulario({
                campo: "desconto_percentual",
                mensagem: MENSAGEM_DESCONTO_CUPOM_INVALIDO,
            });
            setMensagemSucesso("");
            return;
        }

        if (
            valorMinimoCentavos.trim() === "" ||
            !valorMinimoCupomEhValido(Number(valorMinimoCentavos))
        ) {
            setErroFormulario({
                campo: "valor_minimo_centavos",
                mensagem: MENSAGEM_VALOR_MINIMO_CUPOM_INVALIDO,
            });
            setMensagemSucesso("");
            return;
        }

        setErroFormulario(null);
        setMensagemSucesso("");
        setEstaEnviando(true);

        try {
            const resultado = await EditarRegistroCupom({
                cupomSelecionado: {
                    id: cupomSelecionado.id,
                    codigo: codigoCupom,
                    desconto_percentual: Number(descontoPercentual),
                    valor_minimo_centavos: Number(valorMinimoCentavos),
                    valido_ate: validoAte.trim() || null,
                    ativo: situacaoCupom === "1",
                },
            });

            if (!resultado?.sucesso) {
                setErroFormulario({
                    campo: resultado && "campo" in resultado ? resultado.campo : undefined,
                    mensagem: resultado?.erro ?? "Erro ao editar o cupom.",
                });
                return;
            }

            setMensagemSucesso(
                resultado.alterado ? "Cupom atualizado com sucesso!" : "Nenhuma alteração foi feita."
            );
            router.refresh();
        } catch {
            setErroFormulario({
                mensagem: "Não foi possível atualizar o cupom. Tente novamente.",
            });
        } finally {
            setEstaEnviando(false);
        }
    }

    function obterErroDoCampo(campo: string) {
        return erroFormulario?.campo === campo ? erroFormulario.mensagem : "";
    }

    const erroGeral = erroFormulario && !erroFormulario.campo ? erroFormulario.mensagem : "";

    return (
        <form onSubmit={aoEnviarFormulario} noValidate className={CLASSES_FORMULARIO_ADMIN}>
            <CampoInputSelect
                infoInput={{
                    label: "Cupom",
                    id: "cupom",
                    placeholder: "Escolha um cupom...",
                    opcoes: cupons.map((cupom) => ({
                        valor: cupom.id,
                        texto: `${cupom.codigo} (${cupom.desconto_percentual}%)`,
                    })),
                }}
                classes={CLASSES_CAMPO_PADRAO}
                value={cupomSelecionadoId}
                onChange={aoSelecionarCupom}
                msgErro="Selecione um cupom"
            />

            {cupomSelecionado && (
                <>
                    <CampoInput
                        infoInput={{ label: "Código", id: "codigo", type: "text" }}
                        classes={CLASSES_CAMPO_PADRAO}
                        value={codigoCupom}
                        onChange={setCodigoCupom}
                        msgErro={obterErroDoCampo("codigo")}
                    />

                    <CampoInput
                        infoInput={{
                            label: "Desconto (%) — 1 a 20",
                            id: "desconto_percentual",
                            type: "number",
                        }}
                        classes={CLASSES_CAMPO_PADRAO}
                        value={descontoPercentual}
                        onChange={setDescontoPercentual}
                        msgErro={obterErroDoCampo("desconto_percentual")}
                    />

                    <CampoInput
                        infoInput={{
                            label: "Valor mínimo da compra (em centavos)",
                            id: "valor_minimo_centavos",
                            type: "number",
                        }}
                        classes={CLASSES_CAMPO_PADRAO}
                        value={valorMinimoCentavos}
                        onChange={setValorMinimoCentavos}
                        msgErro={obterErroDoCampo("valor_minimo_centavos")}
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
                        msgErro={obterErroDoCampo("valido_ate")}
                    />

                    <CampoInputSelect
                        infoInput={{
                            label: "Situação",
                            id: "ativo",
                            opcoes: [
                                { valor: 1, texto: "Ativo" },
                                { valor: 0, texto: "Inativo" },
                            ],
                        }}
                        classes={CLASSES_CAMPO_PADRAO}
                        value={situacaoCupom}
                        onChange={setSituacaoCupom}
                        msgErro={obterErroDoCampo("ativo")}
                    />
                </>
            )}

            {erroGeral && (
                <p className={CLASSES_CAMPO_PADRAO.mensagemErro} role="alert">
                    {erroGeral}
                </p>
            )}
            {mensagemSucesso && <p role="status">{mensagemSucesso}</p>}

            <div className={CLASSES_PAINEL_BOTOES_ADMIN}>
                {cupomSelecionado && (
                    <BotaoSubmit
                        className={CLASSES_BOTAO_CADASTRO}
                        label="Editar cupom"
                        conteudo={estaEnviando ? "Salvando..." : "Editar cupom"}
                        disabled={!houveAlteracao || estaEnviando}
                    />
                )}
                <Botao
                    className={CLASSES_BOTAO_CADASTRO}
                    conteudo="Voltar"
                    onClick={() => router.push("/admin")}
                />
            </div>
        </form>
    );
}
