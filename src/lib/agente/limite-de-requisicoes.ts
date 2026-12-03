const JANELA_EM_MILISSEGUNDOS = 60_000;
const MAXIMO_DE_REQUISICOES_POR_JANELA = 20;

interface RegistroDeRequisicoes {
    quantidade: number;
    inicioDaJanela: number;
}

const registrosPorIp = new Map<string, RegistroDeRequisicoes>();

export function requisicaoEstaPermitida(ip: string): boolean {
    const agora = Date.now();
    const registroAtual = registrosPorIp.get(ip);

    if (!registroAtual || agora - registroAtual.inicioDaJanela >= JANELA_EM_MILISSEGUNDOS) {
        registrosPorIp.set(ip, { quantidade: 1, inicioDaJanela: agora });
        removerRegistrosExpirados(agora);

        return true;
    }

    if (registroAtual.quantidade >= MAXIMO_DE_REQUISICOES_POR_JANELA) {
        return false;
    }

    registroAtual.quantidade += 1;

    return true;
}

function removerRegistrosExpirados(agora: number): void {
    for (const [ip, registro] of registrosPorIp) {
        if (agora - registro.inicioDaJanela >= JANELA_EM_MILISSEGUNDOS) {
            registrosPorIp.delete(ip);
        }
    }
}
