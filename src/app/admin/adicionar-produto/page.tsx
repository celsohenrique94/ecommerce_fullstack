import { buscarCategorias } from "@/lib/dados/categoria";

import "@/app/cadastro/cadastro.css";
import "../_style/admin.css";

import { InserirDadosProduto } from "./_components/InserirDadosProduto";

export default async function PaginaAdicionarProduto() {
    const categorias = await buscarCategorias();

    return (
        <main>
            <div className="paginaAdmin">
                <h1>Cadastrar Produto</h1>
                <InserirDadosProduto categorias={categorias} />
            </div>
        </main>
    );
}