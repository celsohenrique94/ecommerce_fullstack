import { verifyWebhook } from '@clerk/nextjs/webhooks'
import type { UserJSON } from '@clerk/nextjs/server'
import type { NextRequest } from 'next/server'

import { prisma } from '@/lib/prisma'

const TAMANHO_MAXIMO_DO_NOME = 100
const TAMANHO_MAXIMO_DO_EMAIL = 100

function obterEmailPrincipal(dadosUsuarioClerk: UserJSON): string | null {
    const { email_addresses: emailsDoClerk, primary_email_address_id: idDoEmailPrincipal } =
        dadosUsuarioClerk

    const emailPrincipal = emailsDoClerk.find(
        (emailDoClerk) => emailDoClerk.id === idDoEmailPrincipal
    )

    // O e-mail pode não estar marcado como principal em cadastros antigos.
    const emailEscolhido = emailPrincipal ?? emailsDoClerk[0]

    return emailEscolhido?.email_address.trim().toLowerCase() || null
}

function obterNomeInformadoPeloUsuario(dadosUsuarioClerk: UserJSON): string | null {
    const nomeCompleto = [dadosUsuarioClerk.first_name, dadosUsuarioClerk.last_name]
        .map((parteDoNome) => parteDoNome?.trim())
        .filter(Boolean)
        .join(' ')

    return nomeCompleto || dadosUsuarioClerk.username?.trim() || null
}

function obterNomePadraoAPartirDoEmail(email: string): string {
    // O Clerk trata nome e sobrenome como opcionais. Sem um nome padrão o usuário
    // ficaria autenticado no Clerk, mas sem registro no banco para comprar.
    return email.split('@')[0] || 'Cliente'
}

function montarDadosDoUsuario(dadosUsuarioClerk: UserJSON) {
    const email = obterEmailPrincipal(dadosUsuarioClerk)
    if (!email) return null

    const nomeInformado = obterNomeInformadoPeloUsuario(dadosUsuarioClerk)
    const nome = (nomeInformado ?? obterNomePadraoAPartirDoEmail(email)).slice(
        0,
        TAMANHO_MAXIMO_DO_NOME
    )

    return {
        clerk_id: dadosUsuarioClerk.id,
        email,
        nome,
        deveAtualizarNome: nomeInformado !== null,
    }
}

export async function POST(requisicao: NextRequest) {
    let eventoWebhook: Awaited<ReturnType<typeof verifyWebhook>>

    try {
        eventoWebhook = await verifyWebhook(requisicao)
    } catch {
        return new Response('Assinatura inválida', { status: 400 })
    }

    try {
        if (
            eventoWebhook.type === 'user.created' ||
            eventoWebhook.type === 'user.updated'
        ) {
            const dadosUsuario = montarDadosDoUsuario(eventoWebhook.data)

            // Retorna 200 em erros permanentes de dados; 4xx/5xx fariam o Clerk/Svix reenviar este evento indefinidamente.
            if (!dadosUsuario) {
                console.error(
                    `Usuário ${eventoWebhook.data.id} sem e-mail, não foi salvo`
                )
                return new Response('Ignorado: e-mail ausente', { status: 200 })
            }

            if (dadosUsuario.email.length > TAMANHO_MAXIMO_DO_EMAIL) {
                console.error(
                    `Usuário ${eventoWebhook.data.id} com e-mail acima do limite de ${TAMANHO_MAXIMO_DO_EMAIL} caracteres, não foi salvo`
                )
                return new Response('Ignorado: e-mail excede limite', { status: 200 })
            }

            const { deveAtualizarNome, ...dadosPersistidos } = dadosUsuario

            await prisma.usuario.upsert({
                where: { clerk_id: dadosPersistidos.clerk_id },
                // Não sobrescreve um nome já salvo quando o Clerk envia o usuário sem nome.
                update: deveAtualizarNome
                    ? { email: dadosPersistidos.email, nome: dadosPersistidos.nome }
                    : { email: dadosPersistidos.email },
                create: dadosPersistidos,
            })
        }

        return new Response('Webhook recebido com sucesso', { status: 200 })
    } catch (erro) {
        console.error('Erro ao processar o webhook:', erro)
        return new Response('Erro ao processar o webhook', { status: 500 })
    }
}
