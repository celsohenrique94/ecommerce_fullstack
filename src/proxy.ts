import { clerkMiddleware } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

import { prisma } from '@/lib/prisma'

const ROTAS_APENAS_PARA_ADMIN = ['/admin', '/api/admin']
const ROTAS_APENAS_PARA_NAO_AUTENTICADOS = ['/login', '/cadastro', '/recuperar-senha']
const ROTAS_PRIVADAS = ['/meus-pedidos', '/pagamento-finalizado', '/favoritos']

function caminhoCombinaComAlgumaRota(caminhoAcessado: string, rotas: string[]) {
    return rotas.some(
        (rota) => caminhoAcessado === rota || caminhoAcessado.startsWith(rota + '/')
    )
}

export default clerkMiddleware(async (auth, requisicao) => {
    const { userId } = await auth()
    const usuarioAutenticado = Boolean(userId)
    const caminhoAcessado = requisicao.nextUrl.pathname

    // Logado não deve ver login/cadastro
    if (usuarioAutenticado && caminhoCombinaComAlgumaRota(caminhoAcessado, ROTAS_APENAS_PARA_NAO_AUTENTICADOS)) {
        return NextResponse.redirect(new URL('/', requisicao.url))
    }

    // Visitante não acessa rotas privadas
    if (!usuarioAutenticado && caminhoCombinaComAlgumaRota(caminhoAcessado, ROTAS_PRIVADAS)) {
        return NextResponse.redirect(new URL('/login', requisicao.url))
    }

    // Rotas de admin
    if (caminhoCombinaComAlgumaRota(caminhoAcessado, ROTAS_APENAS_PARA_ADMIN)) {
        const rotaDeApi = caminhoAcessado.startsWith('/api/')

        // Responde 404 na API (em vez de 401/403) e redireciona páginas para não expor a existência de rotas administrativas.
        const negarAcesso = () =>
            rotaDeApi
                ? NextResponse.json({ erro: 'Não encontrado' }, { status: 404 })
                : NextResponse.redirect(new URL('/', requisicao.url))

        if (!userId) return negarAcesso()

        let dadosUsuario
        try {
            dadosUsuario = await prisma.usuario.findUnique({
                where: { clerk_id: userId },
                select: { admin: true },
            })
        } catch (erro) {
            console.error('Erro ao consultar usuário no middleware:', erro)
            return negarAcesso()
        }

        if (dadosUsuario?.admin !== true) return negarAcesso()
    }
})

export const config = {
    matcher: [
        // Ignora arquivos internos do Next.js e arquivos estáticos, a menos que apareçam nos search params
        '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
        // Sempre executa para o caminho de auto-proxy do Clerk
        '/__clerk/:path*',
        // Sempre executa para rotas de API
        '/(api|trpc)(.*)',
    ],
}