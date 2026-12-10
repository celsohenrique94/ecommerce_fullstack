import Link from "next/link";

import { CLASSES_LINK_DESTAQUE, CLASSES_RODAPE_FORMULARIO } from "@/components/classes-formulario";

import { ColetarEmail } from "./_components/ColetarEmail";

export default function RecuperarSenha() {
    return (
        <main className="w-full">
            <section
                className="p-8 sm:p-10 w-full bg-white [border:var(--bordaPadrao)] rounded-2xl shadow-cartao"
                aria-labelledby="tituloRecuperarSenha"
            >
                <h1 id="tituloRecuperarSenha" className="mb-4 text-[1.5em] font-bold text-center">Recuperar senha</h1>
                <p className="mb-[30px] text-[14px] text-texto-suave text-center">
                    Digite o e-mail da sua conta e enviaremos as instruções para criar uma nova senha.
                </p>
                <ColetarEmail />
                <p className={CLASSES_RODAPE_FORMULARIO}>
                    Lembrou a senha?{' '}
                    <Link className={CLASSES_LINK_DESTAQUE} href="/login">
                        Voltar para o login
                    </Link>
                </p>
            </section>
        </main>
    );
}
