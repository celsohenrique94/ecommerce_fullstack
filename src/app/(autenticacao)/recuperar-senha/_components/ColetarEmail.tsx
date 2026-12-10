'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useSignIn } from "@clerk/nextjs";

import { exibirMensagemErro } from "@/lib/utils/mensagem-erro";
import { BotaoSubmit } from "@/components/BotaoSubmit";
import { CampoInput } from "@/components/CampoInput";
import { CLASSES_BOTAO_PRINCIPAL } from "@/components/classes-botoes";
import {
    CLASSES_CAMPO_FORMULARIO,
    CLASSES_FORMULARIO_PADRAO,
    CLASSES_MENSAGEM_ERRO_FORMULARIO,
} from "@/components/classes-formulario";

export function ColetarEmail() {
    const { signIn, errors, fetchStatus} = useSignIn();
    const router = useRouter();

    const [email, setEmail] = useState('');
    const [codigo, setCodigo] = useState('');
    const [senha, setSenha] = useState('');
    const [confirmarSenha, setConfirmarSenha] = useState('');
    const [codigoEnviado, setCodigoEnviado] = useState(false);
    const [erroConfirmarSenha, setErroConfirmarSenha] = useState('');

    const classesRecuperarSenha = CLASSES_CAMPO_FORMULARIO

    const enviarCodigo = async (evento: React.SubmitEvent<HTMLFormElement>) => {
        evento.preventDefault();

        const { error: createError } = await signIn.create({
            identifier: email.trim()
        })

        if (createError) return

        const { error: sendCodeError } = await signIn.resetPasswordEmailCode.sendCode()

        if (sendCodeError) return
        setCodigoEnviado(true)
    }
    
    const verificarCodigo = async (evento: React.SubmitEvent<HTMLFormElement>) => {
        evento.preventDefault()

        const { error } = await signIn.resetPasswordEmailCode.verifyCode({
            code: codigo.trim()
        })

        if (error) return
    }

    const salvarNovaSenha = async (evento: React.SubmitEvent<HTMLFormElement>) => {
        evento.preventDefault()
        setErroConfirmarSenha('')

        if (senha !== confirmarSenha) {
            setErroConfirmarSenha(exibirMensagemErro('senhas_diferentes'))
            return
        }

        const { error } = await signIn.resetPasswordEmailCode.submitPassword({
            password: senha,
            signOutOfOtherSessions: true
        })
        
        if (error) return
        
        if (signIn.status === 'complete') {
            const { error } = await signIn.finalize({
                navigate: async ({ decorateUrl }) => {
                    const url = decorateUrl("/")
                    if (url.startsWith('http')) {
                        window.location.href = url
                    } else {
                        router.push(url)
                    }
                }
            })
            if (error) return

            setCodigo('')
        }
    }

    const erroGlobal = errors.global?.[0];

    return (
        <>
            {!codigoEnviado && (
                <form className={CLASSES_FORMULARIO_PADRAO} onSubmit={enviarCodigo} noValidate>
                    <CampoInput
                        infoInput={{ label: 'Email', id: 'email', type: 'email', autoComplete: 'email' }}
                        classes={classesRecuperarSenha}
                        value={email}
                        onChange={setEmail}
                        msgErro={errors.fields.identifier && exibirMensagemErro(errors.fields.identifier.code)} />
                    {erroGlobal && (
                        <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                            {exibirMensagemErro(erroGlobal.code)}
                        </p>
                    )}
                    <BotaoSubmit
                        className={CLASSES_BOTAO_PRINCIPAL}
                        disabled={fetchStatus === 'fetching'}
                        conteudo={"Enviar"}
                        label={"Botão de enviar código de recuperação"}
                    />
                </form>
            )}

            {codigoEnviado && signIn.status !== 'needs_new_password' && (
                <form className={CLASSES_FORMULARIO_PADRAO} onSubmit={verificarCodigo} noValidate>
                    <CampoInput
                        infoInput={{ label: 'Código', id: 'codigo', type: 'text', autoComplete: 'one-time-code' }}
                        classes={classesRecuperarSenha}
                        value={codigo}
                        onChange={setCodigo}
                        msgErro={errors.fields.code && exibirMensagemErro(errors.fields.code.code)} />

                    {erroGlobal && (
                        <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                            {exibirMensagemErro(erroGlobal.code)}
                        </p>
                    )}

                    <BotaoSubmit
                        className={CLASSES_BOTAO_PRINCIPAL}
                        disabled={fetchStatus === 'fetching'}
                        conteudo={"Verificar código"}
                        label={"Botão de verificar código"}
                    />
                </form>
            )}

            {codigoEnviado && signIn.status === 'needs_new_password' && (
                <form className={CLASSES_FORMULARIO_PADRAO} onSubmit={salvarNovaSenha} noValidate>
                   <CampoInput
                        infoInput={{ label: 'Nova senha', id: 'senha', type: 'password', autoComplete: 'new-password' }}
                        classes={classesRecuperarSenha}
                        value={senha}
                        onChange={(valor) => {setSenha(valor); setErroConfirmarSenha('')}}
                        msgErro={errors.fields.password && exibirMensagemErro(errors.fields.password.code)} />

                    <CampoInput
                        infoInput={{ label: 'Confirmar nova senha', id: 'confirmarSenha', type: 'password', autoComplete: 'new-password' }}
                        classes={classesRecuperarSenha}
                        value={confirmarSenha}
                        onChange={(valor) => {setConfirmarSenha(valor); setErroConfirmarSenha('')}}
                        msgErro={erroConfirmarSenha} />

                    {erroGlobal && (
                        <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                            {exibirMensagemErro(erroGlobal.code)}
                        </p>
                    )}

                    <BotaoSubmit
                        className={CLASSES_BOTAO_PRINCIPAL}
                        disabled={fetchStatus === 'fetching'}
                        conteudo={"Salvar nova senha"}
                        label={"Botão de confirmar nova senha"}
                    />
                </form>
            )}
       </>
    );
}