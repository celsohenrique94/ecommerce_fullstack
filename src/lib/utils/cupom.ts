export const DESCONTO_CUPOM_MINIMO_PERCENTUAL = 1;
export const DESCONTO_CUPOM_MAXIMO_PERCENTUAL = 20;

export const MENSAGEM_CODIGO_CUPOM_INVALIDO =
    "O código deve ter de 3 a 30 caracteres (letras, números, hífen ou _).";
export const MENSAGEM_DESCONTO_CUPOM_INVALIDO =
    "Informe um desconto inteiro entre 1 e 20.";
export const MENSAGEM_VALOR_MINIMO_CUPOM_INVALIDO =
    "O valor mínimo deve ser um número inteiro maior ou igual a zero.";
export const MENSAGEM_DATA_VALIDADE_INVALIDA =
    "Informe uma data de validade válida.";

const PADRAO_CODIGO_CUPOM = /^[A-Z0-9_-]{3,30}$/;
const PADRAO_DATA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const FUSO_SAO_PAULO = "-03:00";

export function normalizarCodigoCupom(codigo: string): string {
    return codigo.trim().toUpperCase();
}

export function codigoCupomEhValido(codigo: string): boolean {
    return PADRAO_CODIGO_CUPOM.test(normalizarCodigoCupom(codigo));
}

export function descontoCupomEhValido(descontoPercentual: number): boolean {
    return (
        Number.isInteger(descontoPercentual) &&
        descontoPercentual >= DESCONTO_CUPOM_MINIMO_PERCENTUAL &&
        descontoPercentual <= DESCONTO_CUPOM_MAXIMO_PERCENTUAL
    );
}

export function valorMinimoCupomEhValido(valorMinimoCentavos: number): boolean {
    return Number.isInteger(valorMinimoCentavos) && valorMinimoCentavos >= 0;
}

export function converterDataFimDoDiaSaoPaulo(dataIso: string): Date | null {
    const correspondencia = PADRAO_DATA_ISO.exec(dataIso.trim());
    if (!correspondencia) {
        return null;
    }

    const ano = Number(correspondencia[1]);
    const mes = Number(correspondencia[2]);
    const dia = Number(correspondencia[3]);

    const dataVerificacao = new Date(Date.UTC(ano, mes - 1, dia));
    const dataCalendarialValida =
        dataVerificacao.getUTCFullYear() === ano &&
        dataVerificacao.getUTCMonth() === mes - 1 &&
        dataVerificacao.getUTCDate() === dia;

    if (!dataCalendarialValida) {
        return null;
    }

    return new Date(`${dataIso.trim()}T23:59:59.999${FUSO_SAO_PAULO}`);
}

export function formatarDataParaInputDate(data: Date | string | null): string {
    if (!data) {
        return "";
    }

    const instanciaData = typeof data === "string" ? new Date(data) : data;
    if (Number.isNaN(instanciaData.getTime())) {
        return "";
    }

    // Locale "en-CA" formata nativamente em AAAA-MM-DD (formato exigido por <input type="date">) no fuso de São Paulo.
    return instanciaData.toLocaleDateString("en-CA", {
        timeZone: "America/Sao_Paulo",
    });
}

export function cupomEstaExpirado(
    validoAte: Date | string | null,
    agora: Date = new Date()
): boolean {
    if (!validoAte) {
        return false;
    }

    const dataLimite = typeof validoAte === "string" ? new Date(validoAte) : validoAte;
    return dataLimite.getTime() < agora.getTime();
}

export function calcularDescontoCupomEmCentavos(
    subtotalCentavos: number,
    descontoPercentual: number
): number {
    if (subtotalCentavos <= 0 || !descontoCupomEhValido(descontoPercentual)) {
        return 0;
    }

    return Math.floor((subtotalCentavos * descontoPercentual) / 100);
}
