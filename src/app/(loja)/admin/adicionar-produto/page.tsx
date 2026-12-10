import { buscarCategorias } from "@/lib/dados/categoria";

import { AvisoDeErro } from "@/components/AvisoDeErro";

import { CLASSES_PAGINA_ADMIN, CLASSES_TITULO_ADMIN } from "@/app/(loja)/admin/_components/classes-admin";

import { InserirDadosProduto } from "./_components/InserirDadosProduto";

export default async function PaginaAdicionarProduto() {
    const categorias = await buscarCategorias().catch((erro) => {
        console.error("Erro ao carregar categorias:", erro);
        return null;
    });

    if (categorias === null) {
        return (
            <main>
                <div className={CLASSES_PAGINA_ADMIN}>
                    <AvisoDeErro mensagem="Não foi possível carregar as categorias." />
                </div>
            </main>
        );
    }

    return (
        <main>
            <div className={CLASSES_PAGINA_ADMIN}>
                <h1 className={CLASSES_TITULO_ADMIN}>Cadastrar Produto</h1>
                <InserirDadosProduto categorias={categorias} />
            </div>
        </main>
    );
}
