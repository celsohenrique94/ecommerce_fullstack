import { LoginUsuario } from './_components/LoginUsuario'

export default async function Login() {
    
    return (
        <main className="flex justify-center items-center my-10 w-full min-h-[500px] font-[inherit]">
            <section className="w-full max-w-[450px] min-h-[400px] bg-white" aria-labelledby="tituloLogin">
                <LoginUsuario/>
            </section>
        </main>
    )
}


