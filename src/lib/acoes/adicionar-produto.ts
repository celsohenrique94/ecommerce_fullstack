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

interface DadosNovoProduto {
    nome: string;
    slug: string;
    descricao: string;
    detalhes: Record<string, string>;
    preco_centavos: number;
    desconto_percentual?: number;
    estoque: number;
    url_imagem: string;
    categoria_id: number;
}

interface InserirProdutoNoBancoParams {
    novoProduto: DadosNovoProduto;
}

export async function inserirProdutoNoBanco({ novoProduto }: InserirProdutoNoBancoParams) {
    if (!(await usuarioLogadoEhAdministrador())) {
        return { sucesso: false, erro: "Acesso negado." };
    }

    try {
        if (!novoProduto.nome.trim() || !novoProduto.slug.trim()) {
            return { sucesso: false, erro: "Nome e Slug são obrigatórios" };
        }

        if (!Number.isInteger(novoProduto.preco_centavos) || novoProduto.preco_centavos <= 0) {
            return { sucesso: false, erro: "O preço deve ser um número inteiro maior que zero" };
        }

        const descontoPercentual = novoProduto.desconto_percentual ?? 0;

        if (!descontoPercentualEhValido(descontoPercentual)) {
            return {
                sucesso: false,
                campo: "desconto_percentual",
                erro: MENSAGEM_DESCONTO_INVALIDO,
            };
        }

        if (!Number.isInteger(novoProduto.estoque) || novoProduto.estoque < 0) {
            return { sucesso: false, erro: "O estoque deve ser um número inteiro maior ou igual a zero" };
        }

        if (!urlDeImagemPertenceAoCloudinary(novoProduto.url_imagem.trim())) {
            return {
                sucesso: false,
                campo: "url_imagem",
                erro: MENSAGEM_URL_DE_IMAGEM_DO_CLOUDINARY,
            };
        }

        const produtoCriado = await prisma.produto.create({
            data: {
                nome: novoProduto.nome.trim(),
                slug: novoProduto.slug.trim().toLowerCase(),
                descricao: novoProduto.descricao.trim(),
                detalhes: novoProduto.detalhes,
                preco_centavos: novoProduto.preco_centavos,
                desconto_percentual: descontoPercentual,
                estoque: novoProduto.estoque,
                url_imagem: novoProduto.url_imagem.trim(),
                categoria_id: novoProduto.categoria_id,
            }
        });

        updateTag("produtos");
        updateTag("produto");
        return { sucesso: true, produto: produtoCriado };

    } catch (erro) {
        if (erro instanceof Prisma.PrismaClientKnownRequestError) {
            if (erro.code === "P2002") {
                return {
                    sucesso: false,
                    campo: "slug",
                    erro: "Já existe um produto cadastrado com esse slug. Escolha outro."
                };
            }
            if (erro.code === "P2003") {
                return {
                    sucesso: false,
                    campo: "categoria",
                    erro: "A categoria selecionada não foi encontrada no banco."
                };
            }
        }

        console.error("Erro ao inserir produto:", erro);
        return {
            sucesso: false,
            erro: "Ocorreu um erro interno ao salvar o produto. Tente novamente."
        };
    }
}