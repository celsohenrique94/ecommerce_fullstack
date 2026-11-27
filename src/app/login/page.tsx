import { LoginUsuario } from './_components/LoginUsuario'

import './_style/login.css'

export default async function Login() {
    
    return (
        <main className="paginaLogin">
            <section className="blocoLogin" aria-labelledby="tituloLogin">
                <LoginUsuario/>
            </section>
        </main>
    )
}


