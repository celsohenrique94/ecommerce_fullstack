import { LoginUsuario } from './_components/LoginUsuario'

export default async function Login() {
    return (
        <main className="w-full font-[inherit]">
            <section
                className="w-full bg-white [border:var(--bordaPadrao)] rounded-2xl shadow-cartao overflow-hidden"
                aria-labelledby="tituloLogin"
            >
                <LoginUsuario />
            </section>
        </main>
    )
}
