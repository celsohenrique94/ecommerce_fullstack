import { CLASSES_PAGINA_ADMIN, CLASSES_TITULO_ADMIN } from "@/app/(loja)/admin/_components/classes-admin";

import { InserirDadosCupom } from "./_components/InserirDadosCupom";

export default function PaginaAdicionarCupom() {
    return (
        <main>
            <div className={CLASSES_PAGINA_ADMIN}>
                <h1 className={CLASSES_TITULO_ADMIN}>Cadastrar Cupom</h1>
                <InserirDadosCupom />
            </div>
        </main>
    );
}
