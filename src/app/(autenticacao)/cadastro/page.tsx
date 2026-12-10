import { FormularioCadastro } from './_components/FormularioCadastro';

export default function CadastrarUsuario() {
    return (
        <main className="w-full">
            <section
                className="p-5 w-full bg-white [border:var(--bordaPadrao)] rounded-2xl shadow-cartao"
                aria-labelledby="tituloCadastro"
            >
                <FormularioCadastro />
            </section>
        </main>
    );
}
