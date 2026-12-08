import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "@/lib/prisma";

export async function buscarCuponsParaAdministracao() {
    "use cache";
    cacheLife("hours");
    cacheTag("cupons");

    return await prisma.cupom.findMany({
        orderBy: { codigo: "asc" },
    });
}
