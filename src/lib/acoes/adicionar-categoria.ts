"use server"

import { updateTag } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import {
    MENSAGEM_URL_DE_IMAGEM_DO_CLOUDINARY,
    urlDeImagemPertenceAoCloudinary,
} from "@/lib/imagens/url-de-imagem-cloudinary";
import { prisma } from "@/lib/prisma";

import { usuarioPossuiPermissaoDeAdmin } from "./verificar-admin";

interface DadosNovaCategoria {
    nome: string;
    slug: string;
    url_banner: string;
}

interface InserirCategoriaNoBancoParams {
    novaCategoria: DadosNovaCategoria;
}

export async function inserirCategoriaNoBanco({ novaCategoria }: InserirCategoriaNoBancoParams) {
    if (!(await usuarioPossuiPermissaoDeAdmin())) {
        return { sucesso: false, erro: "Acesso negado." };
    }

    try {
        const slugLimpo = novaCategoria.slug.trim().toLowerCase();

        if (!novaCategoria.nome.trim() || !slugLimpo || !novaCategoria.url_banner.trim()) {
            return { sucesso: false, erro: "Nome, slug e URL do banner são obrigatórios" };
        }

        if (slugLimpo === "ofertas") {
            return {
                sucesso: false,
                campo: "slug",
                erro: 'O slug "ofertas" é reservado pela loja. Escolha outro.',
            };
        }

        if (!urlDeImagemPertenceAoCloudinary(novaCategoria.url_banner.trim())) {
            return {
                sucesso: false,
                campo: "url_banner",
                erro: MENSAGEM_URL_DE_IMAGEM_DO_CLOUDINARY,
            };
        }

        const categoriaCriada = await prisma.categoria.create({
            data: {
                nome: novaCategoria.nome.trim(),
                slug: slugLimpo,
                url_banner: novaCategoria.url_banner.trim(),
            }
        });

        updateTag("categorias");
        return { sucesso: true, categoria: categoriaCriada };

    } catch (erro) {
        if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002") {
            // No Prisma 7 com @prisma/adapter-pg, o nome da constraint pode vir aninhado em driverAdapterError em vez de meta.target.
            const detalhesMeta = JSON.stringify(erro.meta ?? {}).toLowerCase();
            const conflitoNoNome =
                detalhesMeta.includes("nome") && !detalhesMeta.includes("slug");

            if (conflitoNoNome) {
                return {
                    sucesso: false,
                    campo: "nome",
                    erro: "Já existe uma categoria cadastrada com esse nome. Escolha outro.",
                };
            }

            return {
                sucesso: false,
                campo: "slug",
                erro: "Já existe uma categoria cadastrada com esse slug. Escolha outro.",
            };
        }

        console.error("Erro ao inserir categoria:", erro);
        return {
            sucesso: false,
            erro: "Ocorreu um erro interno ao salvar a categoria. Tente novamente."
        };
    }
}