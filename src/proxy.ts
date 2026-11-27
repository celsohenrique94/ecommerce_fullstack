import { clerkMiddleware } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

const ROTAS_APENAS_PARA_NAO_AUTENTICADOS = ['/login', '/cadastro', '/recuperar-senha']
const ROTAS_PRIVADAS = ['/meus-pedidos', '/pagamento-finalizado']

function caminhoCombinaComAlgumaRota(caminhoAcessado: string, rotas: string[]) {
    return rotas.some(
        (rota) => caminhoAcessado === rota || caminhoAcessado.startsWith(rota + '/')
    )
}

export default clerkMiddleware(async (auth, requisicao) => {
    const { isAuthenticated } = await auth()
    const caminhoAcessado = requisicao.nextUrl.pathname

    const usuarioLogadoEmRotaDeVisitante =
        isAuthenticated &&
        caminhoCombinaComAlgumaRota(caminhoAcessado, ROTAS_APENAS_PARA_NAO_AUTENTICADOS)

    if (usuarioLogadoEmRotaDeVisitante) {
        return NextResponse.redirect(new URL('/', requisicao.url))
    }

    const visitanteEmRotaPrivada =
        !isAuthenticated && caminhoCombinaComAlgumaRota(caminhoAcessado, ROTAS_PRIVADAS)

    if (visitanteEmRotaPrivada) {
        return NextResponse.redirect(new URL('/login', requisicao.url))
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