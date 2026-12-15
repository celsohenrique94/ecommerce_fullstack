import { usuarioPossuiPermissaoDeAdmin } from "@/lib/acoes/verificar-admin";
import { prisma } from "@/lib/prisma";
import { LIMITE_ESTOQUE_BAIXO, type StatusEntrega } from "@/lib/utils/entrega";

const DIAS_FATURAMENTO_RECENTE = 30;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

export interface ProdutoEstoqueBaixo {
    id: number;
    nome: string;
    estoque: number;
}

export interface ResumoAdministracao {
    faturamentoTotalCentavos: number;
    totalPedidosPagos: number;
    faturamentoUltimos30DiasCentavos: number;
    pedidosPagosUltimos30Dias: number;
    pedidosAguardandoEntrega: number;
    produtosEstoqueBaixo: ProdutoEstoqueBaixo[];
}

export interface ItemPedidoAdmin {
    produtoId: number;
    nomeProduto: string;
    quantidade: number;
    precoUnidadeCentavos: number;
}

export interface PedidoAdminSerializado {
    id: number;
    status: "PENDENTE" | "PAGO" | "CANCELADO";
    statusEntrega: StatusEntrega;
    totalCentavos: number;
    freteCentavos: number;
    descontoCupomCentavos: number;
    codigoCupom: string | null;
    cepEntrega: string | null;
    cidadeEntrega: string | null;
    ufEntrega: string | null;
    criadoEmIso: string;
    clienteNome: string;
    clienteEmail: string;
    itens: ItemPedidoAdmin[];
}

export async function buscarResumoAdministracao(): Promise<ResumoAdministracao> {
    if (!(await usuarioPossuiPermissaoDeAdmin())) {
        throw new Error("Acesso negado.");
    }

    const dataLimite30Dias = new Date(Date.now() - DIAS_FATURAMENTO_RECENTE * MS_POR_DIA);

    const [
        resumoTotalPagos,
        resumoUltimos30Dias,
        pedidosAguardandoEntrega,
        produtosEstoqueBaixo,
    ] = await Promise.all([
        prisma.pedido.aggregate({
            where: { status: "PAGO" },
            _sum: { total_centavos: true },
            _count: { _all: true },
        }),
        prisma.pedido.aggregate({
            where: {
                status: "PAGO",
                criado_em: { gte: dataLimite30Dias },
            },
            _sum: { total_centavos: true },
            _count: { _all: true },
        }),
        prisma.pedido.count({
            where: {
                status: "PAGO",
                status_entrega: { not: "ENTREGUE" },
            },
        }),
        prisma.produto.findMany({
            where: {
                ativo: true,
                estoque: { lte: LIMITE_ESTOQUE_BAIXO },
            },
            select: {
                id: true,
                nome: true,
                estoque: true,
            },
            orderBy: [{ estoque: "asc" }, { nome: "asc" }],
        }),
    ]);

    return {
        faturamentoTotalCentavos: resumoTotalPagos._sum.total_centavos ?? 0,
        totalPedidosPagos: resumoTotalPagos._count._all,
        faturamentoUltimos30DiasCentavos: resumoUltimos30Dias._sum.total_centavos ?? 0,
        pedidosPagosUltimos30Dias: resumoUltimos30Dias._count._all,
        pedidosAguardandoEntrega,
        produtosEstoqueBaixo,
    };
}

export async function buscarPedidosParaAdministracao(): Promise<PedidoAdminSerializado[]> {
    if (!(await usuarioPossuiPermissaoDeAdmin())) {
        throw new Error("Acesso negado.");
    }

    const pedidos = await prisma.pedido.findMany({
        orderBy: { id: "desc" },
        include: {
            usuario: {
                select: { nome: true, email: true },
            },
            itens_pedido: {
                orderBy: { produto_id: "asc" },
                include: {
                    produto: { select: { nome: true } },
                },
            },
        },
    });

    return pedidos.map((pedido) => ({
        id: pedido.id,
        status: pedido.status,
        statusEntrega: pedido.status_entrega,
        totalCentavos: pedido.total_centavos,
        freteCentavos: pedido.frete_centavos,
        descontoCupomCentavos: pedido.desconto_cupom_centavos,
        codigoCupom: pedido.codigo_cupom,
        cepEntrega: pedido.cep_entrega,
        cidadeEntrega: pedido.cidade_entrega,
        ufEntrega: pedido.uf_entrega,
        criadoEmIso: pedido.criado_em.toISOString(),
        clienteNome: pedido.usuario.nome,
        clienteEmail: pedido.usuario.email,
        itens: pedido.itens_pedido.map((item) => ({
            produtoId: item.produto_id,
            nomeProduto: item.produto.nome,
            quantidade: item.quantidade,
            precoUnidadeCentavos: item.preco_unidade,
        })),
    }));
}
