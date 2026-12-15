import { auth } from "@clerk/nextjs/server";

import { prisma } from "@/lib/prisma";

/**
 * O matcher do proxy.ts protege a navegação em /admin, mas Server Actions
 * são chamadas por POST direto e não passam por essa verificação.
 * Por isso cada action administrativa precisa confirmar a permissão aqui.
 */
export async function usuarioPossuiPermissaoDeAdmin(): Promise<boolean> {
    const { userId } = await auth();

    if (!userId) return false;

    try {
        const usuario = await prisma.usuario.findUnique({
            where: { clerk_id: userId },
            select: { admin: true },
        });

        return usuario?.admin === true;
    } catch (erro) {
        console.error("Erro ao verificar permissão de administrador:", erro);
        return false;
    }
}
