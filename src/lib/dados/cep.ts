import { cacheLife } from "next/cache";

import { obterDadosFretePorUf } from "@/lib/utils/frete";

const TIMEOUT_VIACEP_EM_MS = 5_000;

export interface EnderecoViaCep {
    cep: string;
    cidade: string;
    uf: string;
}

interface RespostaViaCep {
    erro?: boolean | string;
    localidade?: unknown;
    uf?: unknown;
}

// Cacheia somente resultados definitivos (endereço válido ou CEP inexistente).
// Erros transitórios de rede/timeout lançam exceção para não ficarem em cache.
export async function consultarEnderecoNoViaCep(
    cepLimpo: string
): Promise<EnderecoViaCep | null> {
    "use cache";
    cacheLife("days");

    const resposta = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`, {
        signal: AbortSignal.timeout(TIMEOUT_VIACEP_EM_MS),
    });

    if (!resposta.ok) {
        throw new Error(`ViaCEP retornou status ${resposta.status}`);
    }

    const dados = (await resposta.json()) as RespostaViaCep;

    if (dados.erro === true || dados.erro === "true") {
        return null;
    }

    if (typeof dados.localidade !== "string" || typeof dados.uf !== "string") {
        throw new Error("Resposta inesperada do ViaCEP");
    }

    const cidade = dados.localidade.trim();
    const uf = dados.uf.trim().toUpperCase();

    if (!cidade || !obterDadosFretePorUf(uf)) {
        throw new Error("UF ou cidade inválida retornada pelo ViaCEP");
    }

    return {
        cep: cepLimpo,
        cidade,
        uf,
    };
}
