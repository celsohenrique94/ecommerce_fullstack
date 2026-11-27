import { verifyWebhook } from '@clerk/nextjs/webhooks'
import type { UserJSON } from '@clerk/nextjs/server'
import { NextRequest } from 'next/server'

import { prisma } from '@/lib/prisma'

function extrairDadosUsuarioClerk(dadosUsuarioClerk: UserJSON) {
    const email = dadosUsuarioClerk.email_addresses[0]?.email_address?.trim()

    const nomeCompleto = [dadosUsuarioClerk.first_name, dadosUsuarioClerk.last_name]
        .map((parteDoNome) => parteDoNome?.trim())
        .filter(Boolean)
        .join(' ')

    if (!email || !nomeCompleto) return null

    return {
        clerk_id: dadosUsuarioClerk.id,
        email,
        nome: nomeCompleto,
    }
}

export async function POST(requisicao: NextRequest) {
    try {
        const eventoWebhook = await verifyWebhook(requisicao)

        const eventoDeUsuario =
            eventoWebhook.type === 'user.created' || eventoWebhook.type === 'user.updated'

        if (eventoDeUsuario) {
            const dadosUsuario = extrairDadosUsuarioClerk(eventoWebhook.data)

            if (!dadosUsuario) {
                console.error(
                    `Usuário ${eventoWebhook.data.id} sem nome ou e-mail, não foi salvo`
                )
                return new Response('Ignorado: dados obrigatórios ausentes', { status: 200 })
            }

            await prisma.usuario.upsert({
                where: { clerk_id: dadosUsuario.clerk_id },
                update: { email: dadosUsuario.email, nome: dadosUsuario.nome },
                create: dadosUsuario,
            })
        }

        return new Response('Webhook recebido com sucesso', { status: 200 })
    } catch (erro) {
        console.error('Erro ao processar o webhook:', erro)
        return new Response('Erro ao processar o webhook', { status: 400 })
    }
}