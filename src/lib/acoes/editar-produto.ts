"use server"

import { updateTag } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import {
    MENSAGEM_URL_DE_IMAGEM_DO_CLOUDINARY,
    urlDeImagemPertenceAoCloudinary,
} from "@/lib/imagens/url-de-imagem-cloudinary";
import { prisma } from "@/lib/prisma";
import {
    descontoPercentualEhValido,
    MENSAGEM_DESCONTO_INVALIDO,
} from "@/lib/utils/preco";

import { usuarioLogadoEhAdministrador } from "./verificar-admin";

export interface DadosProdutoEditavel {
    id: number;
    nome: string;
    slug: string;
    descricao: string;
    detalhes: Record<string, string>;
    preco_centavos: number;
    desconto_percentual: number;
    estoque: number;
    url_imagem: string;
    categoria_id: number;
    ativo: boolean;
}

interface ParametrosEditarProduto {
    produtoSelecionado: DadosProdutoEditavel;
}

interface CamposAlterados {
    nome?: string;
    slug?: string;
    descricao?: string;
    detalhes?: Record<string, string>;
    preco_centavos?: number;
    desconto_percentual?: number;
    estoque?: number;
    url_imagem?: string;
    categoria_id?: number;
    ativo?: boolean;
}

function normalizarDetalhes(detalhes: unknown): Record<string, string> {
    if (!detalhes || typeof detalhes !== "object" || Array.isArray(detalhes)) {
        return {};
    }

    return Object.fromEntries(
        Object.entries(detalhes)
            .map(([chave, valor]) => [chave.trim(), String(valor).trim()])
            .filter(([chave]) => chave !== "")
    );
}

function detalhesSaoIguais(
    detalhesAtualizados: Record<string, string>,
    detalhesAtuais: unknown
): boolean {
    const detalhesAtuaisNormalizados = normalizarDetalhes(detalhesAtuais);
    const chavesAtualizadas = Object.keys(detalhesAtualizados).sort();
    const chavesAtuais = Object.keys(detalhesAtuaisNormalizados).sort();

    const mesmasChaves =
        chavesAtualizadas.length === chavesAtuais.length &&
        chavesAtualizadas.every((chave) => chavesAtuais.includes(chave));

    if (!mesmasChaves) return false;

    return chavesAtualizadas.every(
        (chave) => detalhesAtualizados[chave] === detalhesAtuaisNormalizados[chave]
    );
}

export async function EditarRegistroProduto({
    produtoSelecionado,
}: ParametrosEditarProduto) {
    if (!(await usuarioLogadoEhAdministrador())) {
        return { sucesso: false, erro: "Acesso negado." };
    }

    try {
        const nomeLimpo = produtoSelecionado.nome.trim();
        const slugLimpo = produtoSelecionado.slug.trim().toLowerCase();
        const descricaoLimpa = produtoSelecionado.descricao.trim();
        const urlImagemLimpa = produtoSelecionado.url_imagem.trim();
        const detalhesLimpos = normalizarDetalhes(produtoSelecionado.detalhes);

        if (!Number.isInteger(produtoSelecionado.id) || produtoSelecionado.id <= 0) {
            return { sucesso: false, erro: "Produto não encontrado." };
        }
        if (!nomeLimpo) {
            return { sucesso: false, campo: "nome", erro: "O nome não pode ficar vazio." };
        }
        if (!slugLimpo) {
            return { sucesso: false, campo: "slug", erro: "O slug não pode ficar vazio." };
        }
        if (!descricaoLimpa) {
            return { sucesso: false, campo: "descricao", erro: "A descrição não pode ficar vazia." };
        }
        if (!urlImagemLimpa) {
            return { sucesso: false, campo: "url_imagem", erro: "A URL da imagem não pode ficar vazia." };
        }
        if (!urlDeImagemPertenceAoCloudinary(urlImagemLimpa)) {
            return {
                sucesso: false,
                campo: "url_imagem",
                erro: MENSAGEM_URL_DE_IMAGEM_DO_CLOUDINARY,
            };
        }
        if (!Number.isInteger(produtoSelecionado.preco_centavos) || produtoSelecionado.preco_centavos <= 0) {
            return { sucesso: false, campo: "preco_centavos", erro: "O preço deve ser um número inteiro maior que zero." };
        }
        if (!descontoPercentualEhValido(produtoSelecionado.desconto_percentual)) {
            return { sucesso: false, campo: "desconto_percentual", erro: MENSAGEM_DESCONTO_INVALIDO };
        }
        if (!Number.isInteger(produtoSelecionado.estoque) || produtoSelecionado.estoque < 0) {
            return { sucesso: false, campo: "estoque", erro: "O estoque deve ser um número inteiro maior ou igual a zero." };
        }
        if (!Number.isInteger(produtoSelecionado.categoria_id) || produtoSelecionado.categoria_id <= 0) {
            return { sucesso: false, campo: "categoria_id", erro: "Selecione uma categoria válida." };
        }

        const produtoAtualNoBanco = await prisma.produto.findUnique({
            where: { id: produtoSelecionado.id },
        });

        if (!produtoAtualNoBanco) {
            return { sucesso: false, erro: "Produto não encontrado." };
        }

        const camposAlterados: CamposAlterados = {};

        if (nomeLimpo !== produtoAtualNoBanco.nome) {
            camposAlterados.nome = nomeLimpo;
        }
        if (slugLimpo !== produtoAtualNoBanco.slug) {
            camposAlterados.slug = slugLimpo;
        }
        if (descricaoLimpa !== produtoAtualNoBanco.descricao) {
            camposAlterados.descricao = descricaoLimpa;
        }
        if (!detalhesSaoIguais(detalhesLimpos, produtoAtualNoBanco.detalhes)) {
            camposAlterados.detalhes = detalhesLimpos;
        }
        if (produtoSelecionado.preco_centavos !== produtoAtualNoBanco.preco_centavos) {
            camposAlterados.preco_centavos = produtoSelecionado.preco_centavos;
        }
        if (produtoSelecionado.desconto_percentual !== produtoAtualNoBanco.desconto_percentual) {
            camposAlterados.desconto_percentual = produtoSelecionado.desconto_percentual;
        }
        if (produtoSelecionado.estoque !== produtoAtualNoBanco.estoque) {
            camposAlterados.estoque = produtoSelecionado.estoque;
        }
        if (urlImagemLimpa !== produtoAtualNoBanco.url_imagem) {
            camposAlterados.url_imagem = urlImagemLimpa;
        }
        if (produtoSelecionado.categoria_id !== produtoAtualNoBanco.categoria_id) {
            camposAlterados.categoria_id = produtoSelecionado.categoria_id;
        }
        if (produtoSelecionado.ativo !== produtoAtualNoBanco.ativo) {
            camposAlterados.ativo = produtoSelecionado.ativo;
        }

        const nenhumCampoFoiAlterado = Object.keys(camposAlterados).length === 0;

        if (nenhumCampoFoiAlterado) {
            return { sucesso: true, alterado: false, erro: "Nenhuma alteração foi feita." };
        }

        const produtoAtualizado = await prisma.produto.update({
            where: { id: produtoSelecionado.id },
            data: camposAlterados,
        });

        updateTag("produtos");
        updateTag("produto");

        return { sucesso: true, alterado: true, produto: produtoAtualizado };
    } catch (erro) {
        if (erro instanceof Prisma.PrismaClientKnownRequestError) {
            if (erro.code === "P2002") {
                return {
                    sucesso: false,
                    campo: "slug",
                    erro: "Já existe um produto cadastrado com esse slug. Escolha outro.",
                };
            }

            if (erro.code === "P2003") {
                return {
                    sucesso: false,
                    campo: "categoria_id",
                    erro: "A categoria selecionada não foi encontrada no banco.",
                };
            }

            if (erro.code === "P2025") {
                return { sucesso: false, erro: "Produto não encontrado." };
            }
        }

        console.error("Erro ao atualizar produto:", erro);
        return {
            sucesso: false,
            erro: "Ocorreu um erro interno ao atualizar o produto. Tente novamente.",
        };
    }
}
