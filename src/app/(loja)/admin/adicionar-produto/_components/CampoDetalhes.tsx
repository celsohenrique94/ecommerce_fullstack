"use client";

import { useState } from "react";

import { Botao } from "@/components/Botao";
import { CampoInput, type ClassesCampoInput } from "@/components/CampoInput";

interface LinhaDetalhe {
    chave: string;
    valor: string;
}

export interface CampoDetalhesProps {
    classes: ClassesCampoInput;
    onChangeObjeto: (detalhesObjeto: Record<string, string>) => void;
    detalhesIniciais?: Record<string, string>;
    msgErro?: string | false | null;
}

const LINHA_DETALHE_VAZIA: LinhaDetalhe = { chave: "", valor: "" };

export const CampoDetalhes = ({
    classes,
    onChangeObjeto,
    detalhesIniciais = {},
    msgErro
}: CampoDetalhesProps) => {
    // Começa com os dados iniciais (caso seja edição) ou com 1 linha vazia
    const [linhasDetalhes, setLinhasDetalhes] = useState<LinhaDetalhe[]>(() => {
        const entradasIniciais = Object.entries(detalhesIniciais);

        return entradasIniciais.length > 0
            ? entradasIniciais.map(([chave, valor]) => ({ chave, valor: String(valor) }))
            : [{ ...LINHA_DETALHE_VAZIA }];
    });

    // Atualiza as linhas na tela E entrega o objeto pronto para o formulário pai
    const atualizarLinhasENotificarPai = (novasLinhas: LinhaDetalhe[]) => {
        setLinhasDetalhes(novasLinhas);

        const detalhesEmObjeto = novasLinhas.reduce((detalhes, linha) => {
            const chaveSemEspacos = linha.chave.trim();

            if (chaveSemEspacos !== "") {
                detalhes[chaveSemEspacos] = linha.valor.trim();
            }

            return detalhes;
        }, {} as Record<string, string>);

        onChangeObjeto(detalhesEmObjeto);
    };

    const adicionarLinha = () => {
        atualizarLinhasENotificarPai([...linhasDetalhes, { ...LINHA_DETALHE_VAZIA }]);
    };

    const removerLinha = (indiceParaRemover: number) => {
        const linhasRestantes = linhasDetalhes.filter((_, indice) => indice !== indiceParaRemover);
        atualizarLinhasENotificarPai(linhasRestantes);
    };

    const alterarTextoDaLinha = (
        indiceParaAlterar: number,
        campo: "chave" | "valor",
        novoTexto: string
    ) => {
        const linhasAtualizadas = linhasDetalhes.map((linha, indice) =>
            indice === indiceParaAlterar ? { ...linha, [campo]: novoTexto } : linha
        );

        atualizarLinhasENotificarPai(linhasAtualizadas);
    };

    const classesDosCampos = { ...classes, campo: `${classes.campo} flex-1` };

    return (
        <div className={classes.campo}>
            <label className={classes.rotulo}>Detalhes do Produto</label>

            {linhasDetalhes.map((linha, indice) => (
                <div key={indice} className="flex flex-row items-end gap-2.5 mb-2.5">
                    <CampoInput
                        infoInput={{
                            label: `Característica ${indice + 1}`,
                            id: `detalhe-chave-${indice}`,
                            type: "text",
                            obrigatorio: false
                        }}
                        classes={classesDosCampos}
                        value={linha.chave}
                        onChange={(texto) => alterarTextoDaLinha(indice, "chave", texto)}
                    />

                    <CampoInput
                        infoInput={{
                            label: "Valor",
                            id: `detalhe-valor-${indice}`,
                            type: "text",
                            obrigatorio: false
                        }}
                        classes={classesDosCampos}
                        value={linha.valor}
                        onChange={(texto) => alterarTextoDaLinha(indice, "valor", texto)}
                    />

                    {linhasDetalhes.length > 1 && (
                        <Botao
                            className="shrink-0 mb-[7px] px-3.5 py-2.5 text-[1em] font-medium font-[inherit] bg-[#eb8c8c] border-none rounded-[5px] shadow-[1px_1px_1px_rgba(0,0,0,0.151)] cursor-pointer [transition:filter_0.15s_ease] hover:brightness-[0.93] active:brightness-[0.85]"
                            conteudo="Remover"
                            onClick={() => removerLinha(indice)}
                        />
                    )}
                </div>
            ))}

            <Botao
                className="self-start mt-[5px] px-3.5 py-2.5 text-[1em] font-medium font-[inherit] bg-[#8ad68a] border-none rounded-[5px] shadow-[1px_1px_1px_rgba(0,0,0,0.151)] cursor-pointer [transition:filter_0.15s_ease] hover:brightness-[0.93] active:brightness-[0.85]"
                conteudo="+ Adicionar detalhe"
                onClick={adicionarLinha}
            />

            {msgErro && (
                <p className={classes.mensagemErro} role="alert">
                    {msgErro}
                </p>
            )}
        </div>
    );
};