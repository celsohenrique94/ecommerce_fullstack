const JANELA_EM_MILISSEGUNDOS = 60_000;
const MAXIMO_DE_REQUISICOES_POR_JANELA = 20;
const MAXIMO_DE_REGISTROS_EM_MEMORIA = 1000;

interface RegistroDeRequisicoes {
    quantidade: number;
    inicioDaJanela: number;
}

const registrosPorIp = new Map<string, RegistroDeRequisicoes>();

export function requisicaoEstaPermitida(ip: string): boolean {
    const agora = Date.now();
    const registroAtual = registrosPorIp.get(ip);

    if (!registroAtual || agora - registroAtual.inicioDaJanela >= JANELA_EM_MILISSEGUNDOS) {
        // Limita uso de memória contra enxurrada de IPs; deletar antes de reinserir move o IP ao fim do Map para a remoção FIFO descartar o mais antigo.
        if (!registroAtual && registrosPorIp.size >= MAXIMO_DE_REGISTROS_EM_MEMORIA) {
            removerRegistrosExpirados(agora);

            if (registrosPorIp.size >= MAXIMO_DE_REGISTROS_EM_MEMORIA) {
                const ipMaisAntigo = registrosPorIp.keys().next().value;
                if (ipMaisAntigo !== undefined) {
                    registrosPorIp.delete(ipMaisAntigo);
                }
            }
        }

        registrosPorIp.delete(ip);
        registrosPorIp.set(ip, { quantidade: 1, inicioDaJanela: agora });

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
