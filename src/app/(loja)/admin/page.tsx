import { Suspense } from "react";
import Link from "next/link";

import { CLASSES_PAGINA_ADMIN, CLASSES_TITULO_ADMIN } from "./_components/classes-admin";
import { ResumoAdministracao } from "./_components/ResumoAdministracao";
import { SkeletonResumoAdministracao } from "./_components/SkeletonResumoAdministracao";

const opcoesPainelAdmin = [
    { texto: "Gerenciar pedidos", rota: "/admin/pedidos" },
    { texto: "Adicionar produto", rota: "/admin/adicionar-produto" },
    { texto: "Editar produto", rota: "/admin/editar-produto" },
    { texto: "Adicionar categoria", rota: "/admin/adicionar-categoria" },
    { texto: "Editar categoria", rota: "/admin/editar-categoria" },
    { texto: "Adicionar cupom", rota: "/admin/adicionar-cupom" },
    { texto: "Editar cupom", rota: "/admin/editar-cupom" },
];

export default function UsuarioAdmin() {
    return (
        <main>
            <div className={CLASSES_PAGINA_ADMIN}>
                <h1 className={CLASSES_TITULO_ADMIN}>Painel Admin</h1>
                <Suspense fallback={<SkeletonResumoAdministracao />}>
                    <ResumoAdministracao />
                </Suspense>
                <ul className="grid grid-cols-2 gap-5 p-[15px] list-none [@media(max-width:600px)]:grid-cols-1">
                    {opcoesPainelAdmin.map((opcao) => (
                        <li key={opcao.rota} className="p-2.5 text-center bg-white [border:1px_solid_#b4b4b4] rounded-lg shadow-[1px_1px_3px_rgba(0,0,0,0.15)] [transition:transform_0.15s_ease,box-shadow_0.15s_ease,background-color_0.15s_ease] hover:[transform:translateY(-2px)] hover:shadow-[2px_4px_8px_rgba(0,0,0,0.2)] hover:bg-[#8ad68a]">
                            {/* Evita prefetches paralelos das 7 rotas no proxy.ts e no banco ao abrir /admin. */}
                            <Link
                                href={opcao.rota}
                                prefetch={false}
                                className="flex items-center justify-center px-[15px] py-[35px] min-h-[110px] text-[1.1em] font-medium text-inherit rounded-lg no-underline focus-visible:[outline:2px_solid_#3c8c3c] focus-visible:[outline-offset:2px] [@media(max-width:600px)]:py-[25px] [@media(max-width:600px)]:min-h-[80px]"
                            >
                                {opcao.texto}
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </main>
    );
}
