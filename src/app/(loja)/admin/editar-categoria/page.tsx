import { buscarCategorias } from "@/lib/dados/categoria";

import { AvisoDeErro } from "@/components/AvisoDeErro";

import { CLASSES_PAGINA_ADMIN } from "@/app/(loja)/admin/_components/classes-admin";

import { AlterarDadosCategoria } from "./_components/AlterarDadosCategoria";

export default async function EditarCategoria() {
    const dadosCategorias = await buscarCategorias().catch((erro) => {
        console.error("Erro ao carregar categorias:", erro);
        return null;
    });

    if (dadosCategorias === null) {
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
                <AlterarDadosCategoria categorias={dadosCategorias}/>
            </div>
        </main>
    );
}
