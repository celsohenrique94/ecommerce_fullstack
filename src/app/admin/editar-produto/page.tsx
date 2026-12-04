import { buscarCategorias } from "@/lib/dados/categoria";
import { buscarProdutosParaAdministracao } from "@/lib/dados/produto";

import { CLASSES_PAGINA_ADMIN } from "@/app/admin/_components/classes-admin";

import { AlterarDadosProduto } from "./_components/AlterarDadosProduto";

export default async function EditarProduto() {
    const [dadosProdutos, dadosCategorias] = await Promise.all([
        buscarProdutosParaAdministracao(),
        buscarCategorias(),
    ]);

    return (
        <main>
            <div className={CLASSES_PAGINA_ADMIN}>
                <AlterarDadosProduto produtos={dadosProdutos} categorias={dadosCategorias} />
            </div>
        </main>
    );
}
