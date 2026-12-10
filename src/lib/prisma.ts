import { PrismaPg } from '@prisma/adapter-pg'

import { PrismaClient } from '@/generated/prisma/client'

const urlDoBanco = process.env.DATABASE_URL

if (!urlDoBanco) {
    throw new Error('A variável de ambiente DATABASE_URL não está definida')
}

function criarClientePrisma() {
    // Limita conexões simultâneas por instância para evitar estourar o pooler do Supabase.
    const adaptador = new PrismaPg({
        connectionString: urlDoBanco,
        max: 3,
        idleTimeoutMillis: 20_000,
    })
    return new PrismaClient({ adapter: adaptador })
}

const globalParaPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined
}

export const prisma = globalParaPrisma.prisma ?? criarClientePrisma()

if (process.env.NODE_ENV !== 'production') {
    globalParaPrisma.prisma = prisma
}