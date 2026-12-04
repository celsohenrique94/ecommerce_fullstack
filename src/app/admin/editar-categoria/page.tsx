import { buscarCategorias } from "@/lib/dados/categoria";

import { CLASSES_PAGINA_ADMIN } from "@/app/admin/_components/classes-admin";

import { AlterarDadosCategoria } from "./_components/AlterarDadosCategoria";

export default async function EditarCategoria() {
    const dadosCategorias = await buscarCategorias();
    return (
        <main>
            <div className={CLASSES_PAGINA_ADMIN}>
                <AlterarDadosCategoria categorias={dadosCategorias}/>
            </div>
        </main>
    );
}
