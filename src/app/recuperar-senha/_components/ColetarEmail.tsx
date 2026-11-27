'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useSignIn } from "@clerk/nextjs";

import { exibirMensagemErro } from "@/app/utils/mensagem-erro";
import { BotaoSubmit } from "@/components/BotaoSubmit";
import { CampoInput } from "@/components/CampoInput";

export function ColetarEmail() {
    const { signIn, errors, fetchStatus} = useSignIn();
    const router = useRouter();

    const [email, setEmail] = useState('');
    const [codigo, setCodigo] = useState('');
    const [senha, setSenha] = useState('');
    const [confirmarSenha, setConfirmarSenha] = useState('');
    const [codigoEnviado, setCodigoEnviado] = useState(false);
    const [erroConfirmarSenha, setErroConfirmarSenha] = useState('');

    const classesRecuperarSenha = {
        campo: 'campoRecuperarSenha',
        rotulo: 'rotuloCampoRecuperarSenha',
        entrada: 'entradaRecuperarSenha',
        mensagemErro: 'mensagemErroRecuperarSenha',
        }

    const sendCode = async (evento: React.SubmitEvent<HTMLFormElement>) => {
        evento.preventDefault();

        const { error: createError } = await signIn.create({
            identifier: email
        })

        if (createError) return

        const { error: sendCodeError } = await signIn.resetPasswordEmailCode.sendCode()

        if (sendCodeError) return
        setCodigoEnviado(true)
    }
    
    const verifyCode = async (evento: React.SubmitEvent<HTMLFormElement>) => {
        evento.preventDefault()

        const { error } = await signIn.resetPasswordEmailCode.verifyCode({
            code: codigo
        })

        if (error) return
    }

    const submitNewPassword = async (evento: React.SubmitEvent<HTMLFormElement>) => {
        evento.preventDefault()

        if (senha !== confirmarSenha) { // Verifica se as senhas digitadas são iguais, caso contrário exibir uma mensagem de erro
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

    return (
        <>
            {!codigoEnviado && (
                <form className="formularioRecuperarSenha" onSubmit={sendCode} noValidate>
                    <CampoInput
                        infoInput={{ label: 'Email', id: 'email', type: 'email', autoComplete: 'email' }}
                        classes={classesRecuperarSenha}
                        value={email}
                        onChange={setEmail}
                        msgErro={errors.fields.identifier && exibirMensagemErro(errors.fields.identifier.code)} />
                    <BotaoSubmit
                        className={"botaoEnviarRecuperarSenha"}
                        disabled={fetchStatus === 'fetching'}
                        conteudo={"Enviar"}
                        label={"Botão de enviar código de recuperação"}
                    />
                </form>
            )}

            {codigoEnviado && signIn.status !== 'needs_new_password' && (
                <form className="formularioRecuperarSenha" onSubmit={verifyCode} noValidate>
                    <CampoInput
                        infoInput={{ label: 'Código', id: 'codigo', type: 'text', autoComplete: 'one-time-code' }}
                        classes={classesRecuperarSenha}
                        value={codigo}
                        onChange={setCodigo}
                        msgErro={errors.fields.code && exibirMensagemErro(errors.fields.code.code)} />

                    <BotaoSubmit
                        className={"botaoEnviarRecuperarSenha"}
                        disabled={fetchStatus === 'fetching'}
                        conteudo={"Verificar código"}
                        label={"Botão de verificar código"}
                    />
                </form>
            )}

            {codigoEnviado && signIn.status === 'needs_new_password' && (
                <form className="formularioRecuperarSenha" onSubmit={submitNewPassword} noValidate>
                   <CampoInput
                        infoInput={{ label: 'Nova senha', id: 'senha', type: 'password', autoComplete: 'new-password' }}
                        classes={classesRecuperarSenha}
                        value={senha}
                        onChange={setSenha}
                        msgErro={errors.fields.password && exibirMensagemErro(errors.fields.password.code)} />

                    <CampoInput
                        infoInput={{ label: 'Confirmar nova senha', id: 'confirmarSenha', type: 'password', autoComplete: 'new-password' }}
                        classes={classesRecuperarSenha}
                        value={confirmarSenha}
                        onChange={(valor) => {setConfirmarSenha(valor); setErroConfirmarSenha('')}}
                        msgErro={erroConfirmarSenha} />

                    <BotaoSubmit
                        className={"botaoEnviarRecuperarSenha"}
                        disabled={fetchStatus === 'fetching'}
                        conteudo={"Salvar nova senha"}
                        label={"Botão de confirmar nova senha"}
                    />
                </form>
            )}
       </>
    );
}