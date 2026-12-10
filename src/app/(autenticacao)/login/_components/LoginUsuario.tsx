'use client'

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSignIn } from "@clerk/nextjs";

import { Botao } from "@/components/Botao";
import { BotaoSubmit } from "@/components/BotaoSubmit";
import { CampoInput } from "@/components/CampoInput";
import {
    CLASSES_BOTAO_LINK_ACAO,
    CLASSES_BOTAO_PRINCIPAL,
    CLASSES_BOTAO_SECUNDARIO_ACAO,
} from "@/components/classes-botoes";
import {
    CLASSES_CAMPO_FORMULARIO,
    CLASSES_FORMULARIO_PADRAO,
    CLASSES_LINK_DESTAQUE,
    CLASSES_MENSAGEM_CODIGO,
    CLASSES_MENSAGEM_ERRO_FORMULARIO,
    CLASSES_RODAPE_FORMULARIO,
    CLASSES_TITULO_FORMULARIO,
} from "@/components/classes-formulario";

import { exibirMensagemErro } from "@/lib/utils/mensagem-erro";

export function LoginUsuario() {
    const { signIn, errors, fetchStatus } = useSignIn()

    const [emailAddress, setEmailAddress] = useState('');
    const [password, setPassword] = useState('');
    const [code, setCode] = useState('');

    const classesLogin = {
        campo: CLASSES_CAMPO_FORMULARIO.campo,
        rotulo: 'text-[14px] font-medium text-item-menu',
        entrada: 'px-3 py-2.5 w-full text-[16px] border border-borda rounded-md focus:border-botao-destaque focus:shadow-[0_0_0_3px_rgba(194,65,12,0.25)] focus:outline-none',
        mensagemErro: CLASSES_MENSAGEM_ERRO_FORMULARIO,
    }
    const signInAtual = useRef(signIn)

    useLayoutEffect(() => {
        signInAtual.current = signIn
    })

    useLayoutEffect(() => {
        return () => {
            setEmailAddress('')
            setPassword('')
            setCode('')
            signInAtual.current.reset()
        }
    }, [])

    const router = useRouter()

    const handleSubmit = async (evento: React.SubmitEvent<HTMLFormElement>) => {
        evento.preventDefault();

        const { error } = await signIn.password({
            emailAddress: emailAddress.trim(),
            password: password
        })

        if (error) return

        if (signIn.status === 'complete') {
            await signIn.finalize({
                navigate: ({ decorateUrl }) => {
                    const url = decorateUrl('/')
                    if (url.startsWith('http')) {
                        window.location.href = url
                    } else {
                        router.push(url)
                    }
                }
            })
        } else if (signIn.status === 'needs_client_trust') {
            const emailCodeFactor = signIn.supportedSecondFactors.find(
                (factor) => factor.strategy === 'email_code'
            )
            if (emailCodeFactor) {
                await signIn.mfa.sendEmailCode()
            }
        }
    }

    const handleVerify = async (evento: React.SubmitEvent<HTMLFormElement>) => {
        evento.preventDefault()

        const { error } = await signIn.mfa.verifyEmailCode({
            code: code
        })
        if (error) return

        if (signIn.status === 'complete') {
            await signIn.finalize({
                navigate: async ({ decorateUrl }) => {
                    const url = decorateUrl('/')
                    if (url.startsWith('http')) {
                        window.location.href = url
                    } else {
                        router.push(url)
                    }
                }
            })
        }
    }   

    const erroGlobal = errors.global?.[0];

    if (signIn.status === 'needs_client_trust') {
        return (
            <div className="flex justify-center items-center my-10 w-full min-h-[500px] font-[inherit]">
                <div className="w-full max-w-[450px] min-h-[400px] bg-white">
                    <div className="flex flex-col p-10">
                        <h1 className={CLASSES_TITULO_FORMULARIO}>Verificar sua conta</h1>
                        <p className={CLASSES_MENSAGEM_CODIGO}>Um código foi enviado para o seu email</p>

                        <form className={CLASSES_FORMULARIO_PADRAO} onSubmit={handleVerify}>
                            <CampoInput
                                infoInput={{ label: 'Código', id: 'code', type: 'text', autoComplete: 'one-time-code', obrigatorio: false }}
                                classes={classesLogin}
                                value={code}
                                onChange={setCode}
                                msgErro={errors.fields.code && errors.fields.code.message} />
                            {erroGlobal && (
                                <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                                    {exibirMensagemErro(erroGlobal.code)}
                                </p>
                            )}
                            <BotaoSubmit
                                className={CLASSES_BOTAO_PRINCIPAL}
                                label={"Botão de confirmação do código recebido pelo email"}
                                disabled={fetchStatus === 'fetching'}
                                conteudo={"Verificar"}/>
                        </form>

                        <div className="flex flex-col items-center gap-3 mt-[30px]">
                            <Botao
                                className={CLASSES_BOTAO_LINK_ACAO}
                                onClick={() => signIn.mfa.sendEmailCode()}
                                conteudo={"Reenviar o código"}/>
                            <Botao
                                className={CLASSES_BOTAO_SECUNDARIO_ACAO}
                                onClick={() => {
                                    signIn.reset()
                                    setEmailAddress('')
                                    setPassword('')
                                    setCode('')
                                }}
                                conteudo={"Voltar"}/>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col p-10">
            <h1 id="tituloLogin" className={CLASSES_TITULO_FORMULARIO}>Faça seu Login</h1>
            <form className={CLASSES_FORMULARIO_PADRAO} onSubmit={handleSubmit} noValidate>
                <CampoInput
                    infoInput={{ label: 'Email', id: 'email', type: 'email', autoComplete: 'email', obrigatorio: false }}
                    classes={classesLogin}
                    value={emailAddress}
                    onChange={setEmailAddress}
                    msgErro={errors.fields.identifier && exibirMensagemErro(errors.fields.identifier.code)}/>

                <div className={CLASSES_CAMPO_FORMULARIO.campo}>
                    <div className="flex justify-between items-center">
                        <label className="text-[14px] font-medium text-item-menu" htmlFor="password">Senha</label>
                        <Link className="text-[14px] font-semibold no-underline text-botao-destaque hover:underline" href="/recuperar-senha">
                            Esqueceu a senha?
                        </Link>
                    </div>
                    <input
                        className="px-3 py-2.5 w-full text-[16px] border border-borda rounded-md focus:border-botao-destaque focus:shadow-[0_0_0_3px_rgba(194,65,12,0.25)] focus:outline-none"
                        id="password"
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(estado) => setPassword(estado.target.value)}
                    />
                    {errors.fields.password && (
                        <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                            {exibirMensagemErro(errors.fields.password.code)}
                        </p>
                    )}
                </div>

                {erroGlobal && (
                    <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                        {exibirMensagemErro(erroGlobal.code)}
                    </p>
                )}

                <button
                    className={CLASSES_BOTAO_PRINCIPAL}
                    type="submit"
                    disabled={fetchStatus === 'fetching'}
                >
                    Acessar
                </button>
            </form>
            <p className={CLASSES_RODAPE_FORMULARIO}>
                Ainda não tem conta?{' '}
                <Link className={CLASSES_LINK_DESTAQUE} href="/cadastro">
                    Criar conta
                </Link>
            </p>
        </div>
    );
}