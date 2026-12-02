'use client'

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSignIn } from "@clerk/nextjs";

import { Botao } from "@/components/Botao";
import { BotaoSubmit } from "@/components/BotaoSubmit";
import { CampoInput } from "@/components/CampoInput";

import { exibirMensagemErro } from "@/lib/utils/mensagem-erro";

export function LoginUsuario() {
    const { signIn, errors, fetchStatus } = useSignIn()

    const [emailAddress, setEmailAddress] = useState('');
    const [password, setPassword] = useState('');
    const [code, setCode] = useState('');

    const classesLogin = {
        campo: 'campoFormulario',
        rotulo: 'rotuloCampo',
        entrada: 'entradaTexto',
        mensagemErro: 'mensagemErroFormulario',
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
            signInAtual.current.reset()   // descarta o login pendente
        }
    }, [])

    const router = useRouter()

    const handleSubmit = async (evento: React.SubmitEvent<HTMLFormElement>) => { // Esta OK. Ele loga e envia o usuário para a página inicial
        evento.preventDefault();

        const { error } = await signIn.password({ // Coleta os dados
            emailAddress: emailAddress.trim(), // Elimina os espaços vazios
            password: password
        })

        if (error) return // Se as informações inseridas forem incorretas, o Clerk retorna o erro e uma mensagem é exibida.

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

    if (signIn.status === 'needs_client_trust') {
        return (
            <div className="paginaLogin">
                <div className="blocoLogin">
                    <div className="conteudoLogin">
                        <h1 className="tituloFormulario">Verificar sua conta</h1>
                        <p className="mensagemCodigo">Um código foi enviado para o seu email</p>

                        <form className="formularioPadrao" onSubmit={handleVerify}>
                            <CampoInput
                                infoInput={{ label: 'Código', id: 'code', type: 'text', autoComplete: 'one-time-code', obrigatorio: false }}
                                classes={classesLogin}
                                value={code}
                                onChange={setCode}
                                msgErro={errors.fields.code && errors.fields.code.message} />
                            <BotaoSubmit
                                className={"botaoPrincipal"}
                                label={"Botão de confirmação do código recebido pelo email"}
                                disabled={fetchStatus === 'fetching'}
                                conteudo={"Verificar"}/>
                        </form>

                        <div className="acoesVerificacao">
                            <Botao
                                className={"botaoLinkAcao"}
                                onClick={() => signIn.mfa.sendEmailCode()}
                                conteudo={"Reenviar o código"}/>
                            <Botao
                                className={"botaoSecundarioAcao"}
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
        <div className="conteudoLogin">
            <h1 id="tituloLogin" className="tituloFormulario">Faça seu Login</h1>
            <form className="formularioPadrao" onSubmit={handleSubmit} noValidate>
                <CampoInput
                    infoInput={{ label: 'Email', id: 'email', type: 'email', autoComplete: 'email', obrigatorio: false }}
                    classes={classesLogin}
                    value={emailAddress}
                    onChange={setEmailAddress}
                    msgErro={errors.fields.identifier && exibirMensagemErro(errors.fields.identifier.code)}/>

                <div className="campoFormulario">
                    <div className="linhaRotulo">
                        <label className="rotuloCampo" htmlFor="password">Senha</label>
                        <Link className="linkEsqueceuSenha" href="/recuperar-senha">
                            Esqueceu a senha?
                        </Link>
                    </div>
                    <input
                        className="entradaTexto"
                        id="password"
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(estado) => setPassword(estado.target.value)}
                    />
                    {errors.fields.password && (
                        <p className="mensagemErroFormulario" role="alert">
                            {exibirMensagemErro(errors.fields.password.code)}
                        </p>
                    )}
                </div>

                <button className="botaoPrincipal" type="submit">
                    Acessar
                </button>
            </form>
            <p className="rodapeFormulario">
                Ainda não tem conta?{' '}
                <Link className="linkDestaque" href="/cadastro">
                    Criar conta
                </Link>
            </p>
        </div>
    );
}