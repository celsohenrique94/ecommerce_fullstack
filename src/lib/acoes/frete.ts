"use server";

import { consultarEnderecoNoViaCep } from "@/lib/dados/cep";
import {
    cepEhValido,
    limparCep,
    obterDadosFretePorUf,
    type RegiaoBrasil,
} from "@/lib/utils/frete";

export interface DadosFreteConsultado {
    cep: string;
    cidade: string;
    uf: string;
    regiao: RegiaoBrasil;
    prazoTexto: string;
    freteBaseCentavos: number;
}

export type ResultadoConsultaFrete =
    | { sucesso: true; dados: DadosFreteConsultado }
    | {
          sucesso: false;
          codigo: "CEP_INVALIDO" | "CEP_NAO_ENCONTRADO" | "INDISPONIVEL";
          erro: string;
      };

export async function consultarFretePorCep(
    cepInformado: string
): Promise<ResultadoConsultaFrete> {
    if (typeof cepInformado !== "string" || !cepEhValido(cepInformado)) {
        return {
            sucesso: false,
            codigo: "CEP_INVALIDO",
            erro: "Informe um CEP válido com 8 dígitos.",
        };
    }

    const cepLimpo = limparCep(cepInformado);

    try {
        const endereco = await consultarEnderecoNoViaCep(cepLimpo);

        if (!endereco) {
            return {
                sucesso: false,
                codigo: "CEP_NAO_ENCONTRADO",
                erro: "CEP não encontrado. Verifique os números digitados.",
            };
        }

        const dadosRegiao = obterDadosFretePorUf(endereco.uf);

        if (!dadosRegiao) {
            return {
                sucesso: false,
                codigo: "INDISPONIVEL",
                erro: "Não foi possível calcular o frete para este CEP.",
            };
        }

        return {
            sucesso: true,
            dados: {
                cep: endereco.cep,
                cidade: endereco.cidade,
                uf: endereco.uf,
                regiao: dadosRegiao.regiao,
                prazoTexto: dadosRegiao.prazoTexto,
                freteBaseCentavos: dadosRegiao.valorCentavos,
            },
        };
    } catch (erro) {
        console.error("Erro ao consultar CEP no ViaCEP:", erro);
        return {
            sucesso: false,
            codigo: "INDISPONIVEL",
            erro: "Não foi possível consultar o CEP agora. Tente novamente em instantes.",
        };
    }
}
