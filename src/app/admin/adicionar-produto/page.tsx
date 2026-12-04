import { buscarCategorias } from "@/lib/dados/categoria";

import { CLASSES_PAGINA_ADMIN, CLASSES_TITULO_ADMIN } from "@/app/admin/_components/classes-admin";

import { InserirDadosProduto } from "./_components/InserirDadosProduto";

export default async function PaginaAdicionarProduto() {
    const categorias = await buscarCategorias();

    return (
        <main>
            <div className={CLASSES_PAGINA_ADMIN}>
                <h1 className={CLASSES_TITULO_ADMIN}>Cadastrar Produto</h1>
                <InserirDadosProduto categorias={categorias} />
            </div>
        </main>
    );
}
