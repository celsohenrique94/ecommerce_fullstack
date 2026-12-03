// src/lib/agente/tools/buscar-produtos-no-banco.ts
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { formatarValor } from "@/lib/utils/formatar";

import type { FerramentaDoAgente } from "./tipos";

const LIMITE_DE_PRODUTOS_NA_BUSCA = 6;

const argumentosDaBusca = z.object({
    termoDeBusca: z.string().min(1).max(100),
});

async function buscarProdutosNoBanco(termoDeBusca: string) {
    try {
        const produtosDisponiveis = await prisma.produto.findMany({
            where: {
                ativo: true,
                OR: [
                    { nome: { contains: termoDeBusca, mode: "insensitive" } },
                    { descricao: { contains: termoDeBusca, mode: "insensitive" } },
                    { categoria: { nome: { contains: termoDeBusca, mode: "insensitive" } } },
                ],
            },
            take: LIMITE_DE_PRODUTOS_NA_BUSCA,
            select: {
                id: true,
                nome: true,
                preco_centavos: true,
                estoque: true,
                descricao: true,
                detalhes: true,
                categoria: { select: { nome: true } },
            },
        });

        return produtosDisponiveis.map((produto) => ({
            produtoId: produto.id,
            nome: produto.nome,
            preco_formatado: formatarValor(produto.preco_centavos / 100),
            estoque: produto.estoque,
            descricao: produto.descricao,
            detalhes: produto.detalhes,
            categoria: produto.categoria.nome,
        }));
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
                "Busca produtos ativos no catálogo por nome, descrição ou categoria. Use uma palavra-chave curta, sem artigos nem preposições (ex: ração, coleira, shampoo).",
            parameters: {
                type: "object",
                properties: {
                    termoDeBusca: {
                        type: "string",
                        description: "Palavra-chave da busca, por exemplo: ração, coleira, shampoo",
                    },
                },
                required: ["termoDeBusca"],
            },
        },
    },

    async executar(argumentosBrutos) {
        const { termoDeBusca } = argumentosDaBusca.parse(argumentosBrutos);
        const produtosEncontrados = await buscarProdutosNoBanco(termoDeBusca);

        return { produtos: produtosEncontrados };
    },
};
