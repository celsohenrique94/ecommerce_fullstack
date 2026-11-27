import "./cadastro.css";

import { FormularioCadastro } from './_components/FormularioCadastro';

export default function CadastrarUsuario() {
    return (
        <main className="paginaCadastro">
            <section className="blocoCadastro" aria-labelledby="tituloCadastro">
                <FormularioCadastro/>
            </section>
        </main>
    )
}