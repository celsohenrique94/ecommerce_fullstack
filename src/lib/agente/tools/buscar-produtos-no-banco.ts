import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import {
    LIMITE_DE_PRODUTOS_POR_PAGINA,
    LIMITE_MAXIMO_DE_PRODUTOS_POR_PAGINA,
} from "@/lib/agente/limites";
import { prisma } from "@/lib/prisma";
import { formatarValor } from "@/lib/utils/formatar";

import type { FerramentaDoAgente } from "./tipos";

const argumentosDaBusca = z.object({
    termoDeBusca: z.string().min(1).max(100),
    limite: z.number().int().min(1).max(LIMITE_MAXIMO_DE_PRODUTOS_POR_PAGINA).optional(),
    pagina: z.number().int().min(0).optional(),
});

async function buscarProdutosNoBanco(
    termoDeBusca: string,
    limite: number,
    pagina: number
) {
    try {
        const filtro: Prisma.produtoWhereInput = {
            ativo: true,
            OR: [
                { nome: { contains: termoDeBusca, mode: "insensitive" } },
                { descricao: { contains: termoDeBusca, mode: "insensitive" } },
                { categoria: { nome: { contains: termoDeBusca, mode: "insensitive" } } },
            ],
        };

        const [totalEncontrado, produtosEncontrados] = await Promise.all([
            prisma.produto.count({ where: filtro }),
            prisma.produto.findMany({
                where: filtro,
                // Prioriza o que está disponível; a paginação usa esta ordem.
                orderBy: [{ estoque: "desc" }, { nome: "asc" }],
                skip: pagina * limite,
                take: limite,
                select: {
                    id: true,
                    nome: true,
                    preco_centavos: true,
                    estoque: true,
                    descricao: true,
                    detalhes: true,
                    categoria: { select: { nome: true } },
                },
            }),
        ]);

        const produtosFormatados = produtosEncontrados.map((produto) => ({
            produtoId: produto.id,
            nome: produto.nome,
            preco_formatado: formatarValor(produto.preco_centavos / 100),
            estoque: produto.estoque,
            descricao: produto.descricao,
            detalhes: produto.detalhes,
            categoria: produto.categoria.nome,
        }));

        return {
            produtos: produtosFormatados,
            totalEncontrado,
            temMais: pagina * limite + produtosFormatados.length < totalEncontrado,
        };
    } catch (erro) {
        console.error("Erro ao buscar produtos:", erro);
        throw new Error("Não foi possível buscar os produtos agora.");
    }
}

export const ferramentaBuscarProdutos: FerramentaDoAgente = {
    definicao: {
        type: "function",
        function: {
            name: "buscar_produtos",
            description:
                "Busca produtos ativos no catálogo por nome, descrição ou categoria. Use uma palavra-chave curta, sem artigos nem preposições (ex: ração, coleira, shampoo). Se o resultado tiver temMais=true, existem mais produtos do que os exibidos: refine a busca ou consulte a próxima página.",
            parameters: {
                type: "object",
                properties: {
                    termoDeBusca: {
                        type: "string",
                        description: "Palavra-chave da busca, por exemplo: ração, coleira, shampoo",
                    },
                    limite: {
                        type: "integer",
                        minimum: 1,
                        maximum: LIMITE_MAXIMO_DE_PRODUTOS_POR_PAGINA,
                        description: `Quantos produtos retornar por página (padrão ${LIMITE_DE_PRODUTOS_POR_PAGINA}).`,
                    },
                    pagina: {
                        type: "integer",
                        minimum: 0,
                        description: "Página de resultados, começando em 0.",
                    },
                },
                required: ["termoDeBusca"],
            },
        },
    },

    async executar(argumentosBrutos) {
        const {
            termoDeBusca,
            limite = LIMITE_DE_PRODUTOS_POR_PAGINA,
            pagina = 0,
        } = argumentosDaBusca.parse(argumentosBrutos);

        return await buscarProdutosNoBanco(termoDeBusca, limite, pagina);
    },
};
