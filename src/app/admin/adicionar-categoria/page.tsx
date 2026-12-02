import "@/app/cadastro/cadastro.css";
import "../_style/admin.css";

import { InserirDadosCategoria } from "./_components/InserirDadosCategoria";

export default function PaginaAdicionarCategoria() {
    return (
        <main>
            <div className="paginaAdmin">
                <h1>Cadastrar Categoria</h1>
                <InserirDadosCategoria />
            </div>
        </main>
    );
}