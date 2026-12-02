import { buscarCategorias } from "@/lib/dados/categoria";
import { buscarProdutosParaAdministracao } from "@/lib/dados/produto";
import { AlterarDadosProduto } from "./_components/AlterarDadosProduto";
import '../_style/admin.css';
import '@/app/cadastro/cadastro.css';

export default async function EditarProduto() {
    const [dadosProdutos, dadosCategorias] = await Promise.all([
        buscarProdutosParaAdministracao(),
        buscarCategorias(),
    ]);

    return (
        <main>
            <div className="paginaAdmin">
                <AlterarDadosProduto produtos={dadosProdutos} categorias={dadosCategorias} />
            </div>
        </main>
    );
}