import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import {
    LIMITE_DE_PRODUTOS_POR_PAGINA,
    LIMITE_MAXIMO_DE_PRODUTOS_POR_PAGINA,
} from "@/lib/agente/limites";
import { prisma } from "@/lib/prisma";
import { formatarValor } from "@/lib/utils/formatar";
import { calcularPrecoComDesconto, temDesconto } from "@/lib/utils/preco";

import type { FerramentaDoAgente } from "./tipos";

const argumentosDaBusca = z
    .object({
        termoDeBusca: z.string().trim().min(1).max(100).optional(),
        apenasPromocoes: z.boolean().optional(),
        limite: z.number().int().min(1).max(LIMITE_MAXIMO_DE_PRODUTOS_POR_PAGINA).optional(),
        pagina: z.number().int().min(0).optional(),
    })
    .refine((dados) => Boolean(dados.termoDeBusca) || dados.apenasPromocoes === true, {
        message: "Informe termoDeBusca ou apenasPromocoes: true.",
    });

const CAMPOS_PRODUTO_BUSCA = {
    id: true,
    nome: true,
    preco_centavos: true,
    desconto_percentual: true,
    estoque: true,
    descricao: true,
    detalhes: true,
    categoria: { select: { nome: true } },
} satisfies Prisma.produtoSelect;

function normalizarTextoParaBusca(texto: string): string {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

async function buscarProdutosNoBanco(
    termoDeBusca: string | undefined,
    apenasPromocoes: boolean,
    limite: number,
    pagina: number
) {
    try {
        const filtroBase: Prisma.produtoWhereInput = {
            ativo: true,
            ...(apenasPromocoes ? { desconto_percentual: { gt: 0 } } : {}),
        };

        const filtro: Prisma.produtoWhereInput = termoDeBusca
            ? {
                  ...filtroBase,
                  OR: [
                      { nome: { contains: termoDeBusca, mode: "insensitive" } },
                      { descricao: { contains: termoDeBusca, mode: "insensitive" } },
                      { categoria: { nome: { contains: termoDeBusca, mode: "insensitive" } } },
                  ],
              }
            : filtroBase;

        // Em promoções prioriza maior desconto; na busca normal prioriza disponibilidade.
        const ordenacao: Prisma.produtoOrderByWithRelationInput[] = apenasPromocoes
            ? [{ desconto_percentual: "desc" }, { estoque: "desc" }, { nome: "asc" }]
            : [{ estoque: "desc" }, { nome: "asc" }];

        let [totalEncontrado, produtosEncontrados] = await Promise.all([
            prisma.produto.count({ where: filtro }),
            prisma.produto.findMany({
                where: filtro,
                orderBy: ordenacao,
                skip: pagina * limite,
                take: limite,
                select: CAMPOS_PRODUTO_BUSCA,
            }),
        ]);

        // O contains do Postgres diferencia acentos (ex.: "aquario" vs "Aquário").
        // Se a busca direta não achar nada, faz um fallback insensível a acentos.
        if (termoDeBusca && totalEncontrado === 0) {
            const termoNormalizado = normalizarTextoParaBusca(termoDeBusca);
            const candidatos = await prisma.produto.findMany({
                where: filtroBase,
                orderBy: ordenacao,
                select: CAMPOS_PRODUTO_BUSCA,
            });

            const correspondentes = candidatos.filter(
                (produto) =>
                    normalizarTextoParaBusca(produto.nome).includes(termoNormalizado) ||
                    normalizarTextoParaBusca(produto.descricao).includes(termoNormalizado) ||
                    normalizarTextoParaBusca(produto.categoria.nome).includes(termoNormalizado)
            );

            totalEncontrado = correspondentes.length;
            produtosEncontrados = correspondentes.slice(
                pagina * limite,
                (pagina + 1) * limite
            );
        }

        const produtosFormatados = produtosEncontrados.map((produto) => {
            const precoFinalCentavos = calcularPrecoComDesconto(
                produto.preco_centavos,
                produto.desconto_percentual
            );
            const produtoEmPromocao = temDesconto(produto.desconto_percentual);

            return {
                produtoId: produto.id,
                nome: produto.nome,
                preco_formatado: formatarValor(precoFinalCentavos / 100),
                ...(produtoEmPromocao
                    ? {
                          preco_original_formatado: formatarValor(produto.preco_centavos / 100),
                          desconto_percentual: produto.desconto_percentual,
                      }
                    : {}),
                estoque: produto.estoque,
                descricao: produto.descricao,
                detalhes: produto.detalhes,
                categoria: produto.categoria.nome,
            };
        });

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
                "Busca produtos ativos no catálogo por nome, descrição, categoria e/ou promoção. Use uma palavra-chave curta em termoDeBusca (ex: ração, aquário, coleira) sem incluir 'promoção' no termo. Para listar ou filtrar produtos em promoção, passe apenasPromocoes: true (com ou sem termoDeBusca). Se temMais=true, existem mais produtos além desta página.",
            parameters: {
                type: "object",
                properties: {
                    termoDeBusca: {
                        type: "string",
                        description:
                            "Palavra-chave curta da busca (ex: ração, aquário, coleira). Opcional quando apenasPromocoes for true.",
                    },
                    apenasPromocoes: {
                        type: "boolean",
                        description:
                            "Quando true, retorna somente produtos com desconto ativo. Pode ser usado sozinho ou junto com termoDeBusca.",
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
            },
        },
    },

    async executar(argumentosBrutos) {
        const {
            termoDeBusca,
            apenasPromocoes = false,
            limite = LIMITE_DE_PRODUTOS_POR_PAGINA,
            pagina = 0,
        } = argumentosDaBusca.parse(argumentosBrutos);

        return await buscarProdutosNoBanco(termoDeBusca, apenasPromocoes, limite, pagina);
    },
};
