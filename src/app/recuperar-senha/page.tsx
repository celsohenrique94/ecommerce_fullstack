import Link from "next/link";

import { ColetarEmail } from "./_components/ColetarEmail";

import "./_style/recuperar-senha.css";

export default function RecuperarSenha() {
    return (
        <main className="paginaRecuperarSenha">
            <section className="blocoRecuperarSenha" aria-labelledby="tituloRecuperarSenha">
                <h1 id="tituloRecuperarSenha" className="tituloRecuperarSenha">Recuperar senha</h1>
                <p className="descricaoRecuperarSenha">
                    Digite o e-mail da sua conta e enviaremos as instruções para criar uma nova senha.
                </p>
                <ColetarEmail/>
                <p className="rodapeRecuperarSenha">
                    Lembrou a senha?{' '}
                    <Link className="linkVoltarLogin" href="/login">
                        Voltar para o login
                    </Link>
                </p>
            </section>
        </main>
    );
}
