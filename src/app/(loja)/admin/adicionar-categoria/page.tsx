import { CLASSES_PAGINA_ADMIN, CLASSES_TITULO_ADMIN } from "@/app/(loja)/admin/_components/classes-admin";

import { InserirDadosCategoria } from "./_components/InserirDadosCategoria";

export default function PaginaAdicionarCategoria() {
    return (
        <main>
            <div className={CLASSES_PAGINA_ADMIN}>
                <h1 className={CLASSES_TITULO_ADMIN}>Cadastrar Categoria</h1>
                <InserirDadosCategoria />
            </div>
        </main>
    );
}
