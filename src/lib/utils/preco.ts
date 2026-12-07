export const DESCONTO_MINIMO_PERCENTUAL = 0;
export const DESCONTO_MAXIMO_PERCENTUAL = 65;

export const MENSAGEM_DESCONTO_INVALIDO =
    "Informe um desconto inteiro entre 0 e 65.";

export function descontoPercentualEhValido(descontoPercentual: number): boolean {
    return (
        Number.isInteger(descontoPercentual) &&
        descontoPercentual >= DESCONTO_MINIMO_PERCENTUAL &&
        descontoPercentual <= DESCONTO_MAXIMO_PERCENTUAL
    );
}

export function temDesconto(descontoPercentual: number): boolean {
    return descontoPercentual > DESCONTO_MINIMO_PERCENTUAL;
}

function ajustarParaFinalNoventaENove(valorEmCentavos: number): number {
    if (valorEmCentavos < 100 || valorEmCentavos % 100 === 99) {
        return valorEmCentavos;
    }

    return Math.floor(valorEmCentavos / 100) * 100 - 1;
}

export function calcularPrecoComDesconto(
    precoCentavos: number,
    descontoPercentual: number
): number {
    const descontoLimitado = Math.min(
        Math.max(descontoPercentual, DESCONTO_MINIMO_PERCENTUAL),
        DESCONTO_MAXIMO_PERCENTUAL
    );

    if (descontoLimitado <= DESCONTO_MINIMO_PERCENTUAL) {
        return precoCentavos;
    }

    // Usa aritmética inteira antes da divisão para evitar erro de ponto flutuante no floor.
    const precoDescontadoEmCentavos = Math.floor(
        (precoCentavos * (100 - descontoLimitado)) / 100
    );

    return ajustarParaFinalNoventaENove(precoDescontadoEmCentavos);
}
