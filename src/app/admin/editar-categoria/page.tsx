import { buscarCategorias } from "@/lib/dados/categoria";
import { AlterarDadosCategoria } from "./_components/AlterarDadosCategoria";
import '../_style/admin.css';
import '@/app/cadastro/cadastro.css';

export default async function EditarCategoria() {
    const dadosCategorias = await buscarCategorias();
    return (
        <main>
            <div className="paginaAdmin">
                <AlterarDadosCategoria categorias={dadosCategorias}/>
            </div>
        </main>
    );
}