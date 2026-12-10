import { Suspense } from "react";
import { connection } from "next/server";

import { CLASSES_PAGINA_ADMIN, CLASSES_TITULO_ADMIN } from "@/app/(loja)/admin/_components/classes-admin";
import { AvisoDeErro } from "@/components/AvisoDeErro";
import { buscarPedidosParaAdministracao } from "@/lib/dados/admin-pedidos";

import { GerenciadorPedidosAdmin } from "./_components/GerenciadorPedidosAdmin";
import { SkeletonPedidosAdmin } from "./_components/SkeletonPedidosAdmin";

async function ConteudoPedidosAdmin() {
    await connection();

    const pedidos = await buscarPedidosParaAdministracao().catch((erro) => {
        console.error("Erro ao carregar pedidos administrativos:", erro);
        return null;
    });

    if (pedidos === null) {
        return (
            <div className="p-[15px]">
                <AvisoDeErro mensagem="Não foi possível carregar os pedidos agora." />
            </div>
        );
    }

    return <GerenciadorPedidosAdmin pedidos={pedidos} />;
}

export default function PaginaPedidosAdmin() {
    return (
        <main>
            <div className={CLASSES_PAGINA_ADMIN}>
                <h1 className={CLASSES_TITULO_ADMIN}>Gerenciar Pedidos</h1>
                <Suspense fallback={<SkeletonPedidosAdmin />}>
                    <ConteudoPedidosAdmin />
                </Suspense>
            </div>
        </main>
    );
}
