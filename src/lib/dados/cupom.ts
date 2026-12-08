import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "@/lib/prisma";

export interface CupomBanner {
    id: number;
    codigo: string;
    desconto_percentual: number;
    valor_minimo_centavos: number;
}

export async function buscarCuponsParaAdministracao() {
    "use cache";
    cacheLife("hours");
    cacheTag("cupons");

    return await prisma.cupom.findMany({
        orderBy: { codigo: "asc" },
    });
}

export async function buscarCuponsAtivosParaBanner(): Promise<CupomBanner[]> {
    "use cache";
    cacheLife("minutes");
    cacheTag("cupons");

    const agora = new Date();

    return await prisma.cupom.findMany({
        where: {
            ativo: true,
            OR: [{ valido_ate: null }, { valido_ate: { gte: agora } }],
        },
        select: {
            id: true,
            codigo: true,
            desconto_percentual: true,
            valor_minimo_centavos: true,
        },
        orderBy: [{ desconto_percentual: "desc" }, { id: "desc" }],
    });
}
