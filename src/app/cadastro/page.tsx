import { FormularioCadastro } from './_components/FormularioCadastro';

export default function CadastrarUsuario() {
    return (
        <main className="flex justify-center items-center my-5 px-5 min-h-[500px]">
            <section className="p-5 w-full max-w-[450px] bg-white" aria-labelledby="tituloCadastro">
                <FormularioCadastro/>
            </section>
        </main>
    )
}