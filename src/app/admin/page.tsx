import Link from "next/link";

import "./_style/admin.css";

const opcoesPainelAdmin = [
    { texto: "Adicionar produto", rota: "/admin/adicionar-produto" },
    { texto: "Editar produto", rota: "/admin/editar-produto" },
    { texto: "Adicionar categoria", rota: "/admin/adicionar-categoria" },
    { texto: "Editar categoria", rota: "/admin/editar-categoria" },
];

export default function UsuarioAdmin() {
    return (
        <main>
            <div className="paginaAdmin">
                <h1>Painel Admin</h1>
                <ul className="listaOpcoes listaOpcoesPainel">
                    {opcoesPainelAdmin.map((opcao) => (
                        <li key={opcao.rota}>
                            <Link href={opcao.rota} className="linkOpcaoAdmin">
                                {opcao.texto}
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </main>
    );
}