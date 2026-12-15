import { prisma } from "@/lib/prisma";

const JANELA_EM_SEGUNDOS = 60;
const MAXIMO_DE_REQUISICOES_POR_JANELA = 20;

export async function requisicaoEstaPermitida(ip: string): Promise<boolean> {
    // Conta em um único comando para que requisições simultâneas, mesmo em servidores diferentes, não furem o limite.
    // Usa o relógio do banco e para de somar logo acima do limite, para a quantidade não estourar o SMALLINT.
    const [{ quantidade }] = await prisma.$queryRaw<{ quantidade: number }[]>`
        INSERT INTO limite_assistente AS registro (ip, quantidade, inicio_da_janela)
        VALUES (${ip}, 1, now())
        ON CONFLICT (ip) DO UPDATE SET
            quantidade = CASE
                WHEN registro.inicio_da_janela <= now() - make_interval(secs => ${JANELA_EM_SEGUNDOS}) THEN 1
                ELSE LEAST(registro.quantidade + 1, ${MAXIMO_DE_REQUISICOES_POR_JANELA + 1})
            END,
            inicio_da_janela = CASE
                WHEN registro.inicio_da_janela <= now() - make_interval(secs => ${JANELA_EM_SEGUNDOS}) THEN now()
                ELSE registro.inicio_da_janela
            END
        RETURNING quantidade`;

    if (quantidade === 1) {
        await removerRegistrosExpirados();
    }

    return quantidade <= MAXIMO_DE_REQUISICOES_POR_JANELA;
}

async function removerRegistrosExpirados(): Promise<void> {
    try {
        await prisma.limite_assistente.deleteMany({
            where: {
                inicio_da_janela: { lt: new Date(Date.now() - JANELA_EM_SEGUNDOS * 1000) },
            },
        });
    } catch (erro) {
        console.error("Erro ao limpar registros vencidos do limite do chat:", erro);
    }
}
