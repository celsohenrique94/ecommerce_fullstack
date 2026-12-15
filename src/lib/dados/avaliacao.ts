import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "@/lib/prisma";
import { mascararNome } from "@/lib/utils/formatar";

export interface AvaliacaoDoProduto {
    id: number;
    nota: number;
    comentario: string | null;
    criadoEm: Date;
    nomeAutor: string;
}

export type ResultadoAvaliacoesDoProduto =
    | {
          sucesso: true;
          avaliacoes: AvaliacaoDoProduto[];
          mediaDasNotas: number | null;
          totalDeAvaliacoes: number;
      }
    | {
          sucesso: false;
          mensagem: string;
      };

async function consultarAvaliacoesNoBanco(produtoId: number) {
    "use cache";
    cacheLife("hours");
    cacheTag(`avaliacoes-produto-${produtoId}`);

    const [avaliacoesEncontradas, agregacaoDasNotas] = await Promise.all([
        prisma.avaliacao.findMany({
            where: { produto_id: produtoId },
            orderBy: { criado_em: "desc" },
            select: {
                id: true,
                nota: true,
                comentario: true,
                criado_em: true,
                usuario: { select: { nome: true } },
            },
        }),
        prisma.avaliacao.aggregate({
            where: { produto_id: produtoId },
            _avg: { nota: true },
            _count: { _all: true },
        }),
    ]);

    const avaliacoes: AvaliacaoDoProduto[] = avaliacoesEncontradas.map((avaliacao) => ({
        id: avaliacao.id,
        nota: avaliacao.nota,
        comentario: avaliacao.comentario,
        criadoEm: avaliacao.criado_em,
        nomeAutor: mascararNome(avaliacao.usuario.nome),
    }));

    const mediaDasNotas =
        agregacaoDasNotas._avg.nota === null
            ? null
            : Number(agregacaoDasNotas._avg.nota);

    return {
        avaliacoes,
        mediaDasNotas,
        totalDeAvaliacoes: agregacaoDasNotas._count._all,
    };
}

// Mantém o try/catch fora de "use cache" para que falhas temporárias do banco não sejam cacheadas.
export async function buscarAvaliacoesDoProduto(
    produtoId: number
): Promise<ResultadoAvaliacoesDoProduto> {
    try {
        const dados = await consultarAvaliacoesNoBanco(produtoId);

        return {
            sucesso: true,
            ...dados,
        };
    } catch (erro) {
        console.error("Erro ao buscar avaliações do produto:", erro);
        return {
            sucesso: false,
            mensagem: "Não foi possível carregar as avaliações agora.",
        };
    }
}
