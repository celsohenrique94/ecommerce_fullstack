import { buscarCategorias } from "@/lib/dados/categoria";
import { buscarProdutosParaAdministracao } from "@/lib/dados/produto";

import { AvisoDeErro } from "@/components/AvisoDeErro";

import { CLASSES_PAGINA_ADMIN } from "@/app/(loja)/admin/_components/classes-admin";

import { AlterarDadosProduto } from "./_components/AlterarDadosProduto";

export default async function EditarProduto() {
    const dados = await Promise.all([
        buscarProdutosParaAdministracao(),
        buscarCategorias(),
    ]).catch((erro) => {
        console.error("Erro ao carregar produtos e categorias:", erro);
        return null;
    });

    if (dados === null) {
        return (
            <main>
                <div className={CLASSES_PAGINA_ADMIN}>
                    <AvisoDeErro mensagem="Não foi possível carregar os produtos e categorias." />
                </div>
            </main>
        );
    }

    const [dadosProdutos, dadosCategorias] = dados;

    return (
        <main>
            <div className={CLASSES_PAGINA_ADMIN}>
                <AlterarDadosProduto produtos={dadosProdutos} categorias={dadosCategorias} />
            </div>
        </main>
    );
}
