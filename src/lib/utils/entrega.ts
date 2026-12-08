export const LIMITE_ESTOQUE_BAIXO = 5;

export const STATUS_ENTREGA_VALIDOS = [
    "AGUARDANDO_ENVIO",
    "EM_SEPARACAO",
    "ENVIADO",
    "ENTREGUE",
] as const;

export type StatusEntrega = (typeof STATUS_ENTREGA_VALIDOS)[number];

export interface InformacoesStatusEntrega {
    rotulo: string;
    classesBadge: string;
    descricao: string;
}

export const INFORMACOES_STATUS_ENTREGA: Record<StatusEntrega, InformacoesStatusEntrega> = {
    AGUARDANDO_ENVIO: {
        rotulo: "Aguardando envio",
        classesBadge: "text-[#854d0e] bg-[#fef9c3]",
        descricao: "Pedido confirmado, aguardando separação",
    },
    EM_SEPARACAO: {
        rotulo: "Em separação",
        classesBadge: "text-[#9a3412] bg-[#ffedd5]",
        descricao: "Estamos preparando os itens do seu pedido",
    },
    ENVIADO: {
        rotulo: "Enviado",
        classesBadge: "text-[#1d4ed8] bg-[#dbeafe]",
        descricao: "Pedido despachado e a caminho do endereço",
    },
    ENTREGUE: {
        rotulo: "Entregue",
        classesBadge: "text-[#166534] bg-[#dcfce7]",
        descricao: "Pedido entregue com sucesso",
    },
};

export function validarStatusEntrega(valor: unknown): valor is StatusEntrega {
    return (
        typeof valor === "string" &&
        (STATUS_ENTREGA_VALIDOS as readonly string[]).includes(valor)
    );
}

export function obterRotuloStatusEntrega(status: string): string {
    if (validarStatusEntrega(status)) {
        return INFORMACOES_STATUS_ENTREGA[status].rotulo;
    }
    return status;
}
