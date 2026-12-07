export const VALOR_MINIMO_FRETE_GRATIS_CENTAVOS = 20_000;

export type RegiaoBrasil =
    | "Sul"
    | "Sudeste"
    | "Centro-Oeste"
    | "Nordeste"
    | "Norte";

export interface DadosFretePorRegiao {
    regiao: RegiaoBrasil;
    valorCentavos: number;
    prazoTexto: string;
}

const TABELA_FRETE_POR_REGIAO: Record<
    RegiaoBrasil,
    { valorCentavos: number; prazoTexto: string }
> = {
    Sul: { valorCentavos: 1000, prazoTexto: "2 a 3 dias úteis" },
    Sudeste: { valorCentavos: 1500, prazoTexto: "3 a 5 dias úteis" },
    "Centro-Oeste": { valorCentavos: 2000, prazoTexto: "4 a 6 dias úteis" },
    Nordeste: { valorCentavos: 2500, prazoTexto: "5 a 8 dias úteis" },
    Norte: { valorCentavos: 3000, prazoTexto: "7 a 10 dias úteis" },
};

const REGIAO_POR_UF: Record<string, RegiaoBrasil> = {
    PR: "Sul",
    SC: "Sul",
    RS: "Sul",
    SP: "Sudeste",
    RJ: "Sudeste",
    MG: "Sudeste",
    ES: "Sudeste",
    DF: "Centro-Oeste",
    GO: "Centro-Oeste",
    MT: "Centro-Oeste",
    MS: "Centro-Oeste",
    AL: "Nordeste",
    BA: "Nordeste",
    CE: "Nordeste",
    MA: "Nordeste",
    PB: "Nordeste",
    PE: "Nordeste",
    PI: "Nordeste",
    RN: "Nordeste",
    SE: "Nordeste",
    AC: "Norte",
    AM: "Norte",
    AP: "Norte",
    PA: "Norte",
    RO: "Norte",
    RR: "Norte",
    TO: "Norte",
};

export function limparCep(cep: string): string {
    return cep.replace(/\D/g, "").slice(0, 8);
}

export function cepEhValido(cep: string): boolean {
    return /^\d{8}$/.test(cep.replace(/\D/g, ""));
}

export function formatarCep(cep: string): string {
    const digitos = limparCep(cep);

    if (digitos.length <= 5) {
        return digitos;
    }

    return `${digitos.slice(0, 5)}-${digitos.slice(5)}`;
}

export function obterDadosFretePorUf(uf: string): DadosFretePorRegiao | null {
    const ufNormalizada = uf.trim().toUpperCase();
    const regiao = REGIAO_POR_UF[ufNormalizada];

    if (!regiao) {
        return null;
    }

    return {
        regiao,
        ...TABELA_FRETE_POR_REGIAO[regiao],
    };
}

export function calcularFreteEmCentavos(
    subtotalCentavos: number,
    freteBaseCentavos: number
): number {
    if (subtotalCentavos >= VALOR_MINIMO_FRETE_GRATIS_CENTAVOS) {
        return 0;
    }

    return freteBaseCentavos;
}

export function calcularValorRestanteParaFreteGratis(subtotalCentavos: number): number {
    return Math.max(0, VALOR_MINIMO_FRETE_GRATIS_CENTAVOS - subtotalCentavos);
}
