"use server"

import { updateTag } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import {
    MENSAGEM_URL_DE_IMAGEM_DO_CLOUDINARY,
    urlDeImagemPertenceAoCloudinary,
} from "@/lib/imagens/url-de-imagem-cloudinary";
import { prisma } from "@/lib/prisma";

import { usuarioPossuiPermissaoDeAdmin } from "./verificar-admin";

interface DadosCategoria {
    id: number;
    nome: string;
    slug: string;
    url_banner: string;
}

interface ParametrosEditarCategoria {
    categoriaSelecionada: DadosCategoria;
}

interface CamposAlterados {
    nome?: string;
    slug?: string;
    url_banner?: string;
}

export async function EditarRegistroCategoria({ categoriaSelecionada }: ParametrosEditarCategoria) {
    if (!(await usuarioPossuiPermissaoDeAdmin())) {
        return { sucesso: false, erro: "Acesso negado." };
    }

    try {
        const nomeLimpo = categoriaSelecionada.nome.trim();
        const slugLimpo = categoriaSelecionada.slug.trim().toLowerCase();
        const urlBannerLimpa = categoriaSelecionada.url_banner.trim();

        if (!nomeLimpo) {
            return { sucesso: false, campo: "nome", erro: "O nome não pode ficar vazio." };
        }
        if (!slugLimpo) {
            return { sucesso: false, campo: "slug", erro: "O slug não pode ficar vazio." };
        }
        if (slugLimpo === "ofertas") {
            return {
                sucesso: false,
                campo: "slug",
                erro: 'O slug "ofertas" é reservado pela loja. Escolha outro.',
            };
        }
        if (!urlBannerLimpa) {
            return { sucesso: false, campo: "url_banner", erro: "O banner não pode ficar vazio." };
        }
        if (!urlDeImagemPertenceAoCloudinary(urlBannerLimpa)) {
            return {
                sucesso: false,
                campo: "url_banner",
                erro: MENSAGEM_URL_DE_IMAGEM_DO_CLOUDINARY,
            };
        }

        const categoriaAtualNoBanco = await prisma.categoria.findUnique({
            where: { id: categoriaSelecionada.id },
        });

        if (!categoriaAtualNoBanco) {
            return { sucesso: false, erro: "Categoria não encontrada." };
        }

        // Só envia ao banco o que realmente mudou.
        const camposAlterados: CamposAlterados = {};

        if (nomeLimpo !== categoriaAtualNoBanco.nome) {
            camposAlterados.nome = nomeLimpo;
        }
        if (slugLimpo !== categoriaAtualNoBanco.slug) {
            camposAlterados.slug = slugLimpo;
        }
        if (urlBannerLimpa !== categoriaAtualNoBanco.url_banner) {
            camposAlterados.url_banner = urlBannerLimpa;
        }

        const nenhumCampoFoiAlterado = Object.keys(camposAlterados).length === 0;

        if (nenhumCampoFoiAlterado) {
            return { sucesso: true, alterado: false, erro: "Nenhuma alteração foi feita." };
        }

        const categoriaAtualizada = await prisma.categoria.update({
            where: { id: categoriaSelecionada.id },
            data: camposAlterados,
        });

        updateTag("categorias");

        return { sucesso: true, alterado: true, categoria: categoriaAtualizada };

    } catch (erro) {
        if (erro instanceof Prisma.PrismaClientKnownRequestError) {
            // P2002 = nome ou slug duplicado; P2025 = registro removido.
            const registroDuplicado = erro.code === "P2002";
            const categoriaNaoExiste = erro.code === "P2025";

            if (registroDuplicado) {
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

            if (categoriaNaoExiste) {
                return { sucesso: false, erro: "Categoria não encontrada." };
            }
        }

        console.error("Erro ao atualizar categoria:", erro);
        return {
            sucesso: false,
            erro: "Ocorreu um erro interno ao atualizar a categoria. Tente novamente.",
        };
    }
}