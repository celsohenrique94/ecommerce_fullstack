'use client'

import { useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useSignUp } from '@clerk/nextjs';

import { exibirMensagemErro } from '@/lib/utils/mensagem-erro';
import { Botao } from '@/components/Botao';
import { BotaoSubmit } from '@/components/BotaoSubmit';
import { CampoInput } from '@/components/CampoInput';
import {
    CLASSES_BOTAO_LINK_ACAO,
    CLASSES_BOTAO_PRINCIPAL,
    CLASSES_BOTAO_SECUNDARIO_ACAO,
} from '@/components/classes-botoes';
import {
    CLASSES_CAMPO_CADASTRO,
    CLASSES_FORMULARIO_PADRAO,
    CLASSES_LINK_DESTAQUE,
    CLASSES_MENSAGEM_CODIGO,
    CLASSES_MENSAGEM_ERRO_FORMULARIO,
    CLASSES_RODAPE_FORMULARIO,
    CLASSES_TITULO_FORMULARIO,
} from '@/components/classes-formulario';

export const FormularioCadastro = () => {
    const router = useRouter()
    
    const { signUp, errors, fetchStatus } = useSignUp()

    const [nome, setNome] = useState('')
    const [sobrenome, setSobrenome] = useState('')
    const [email, setEmail] = useState('')
    const [senha, setSenha] = useState('')
    const [codigo, setCodigo] = useState('')
    const [confirmarSenha, setConfirmarSenha] = useState('')
    const [erroConfirmarSenha, setErroConfirmarSenha] = useState('')
    const [corrigidos, setCorrigidos] = useState<Record<string, boolean>>({})

    const classesCadastro = CLASSES_CAMPO_CADASTRO

    const corrigir = (campo: string) =>
        setCorrigidos((anterior) => ({ ...anterior, [campo]: true }))

    const signUpAtual = useRef(signUp)

    useLayoutEffect(() => {
        signUpAtual.current = signUp
    })

    useLayoutEffect(() => {
        return () => {
            setNome('')
            setSobrenome('')
            setEmail('')
            setSenha('')
            setConfirmarSenha('')
            setCodigo('')
            setErroConfirmarSenha('')
            setCorrigidos({})
            signUpAtual.current.reset() 
        }
    }, [])

    const aoCadastrar = async (evento: React.SubmitEvent<HTMLFormElement>) => {
        
        evento.preventDefault()
        setErroConfirmarSenha('')

        if (senha !== confirmarSenha) {
            setErroConfirmarSenha(exibirMensagemErro('senhas_diferentes'))
            return
        }

        const { error } = await signUp.password({
            firstName: nome.trim(),
            lastName: sobrenome.trim(),
            emailAddress: email.trim(),
            password: senha,
        })
        
        setCorrigidos({})

        if (error) return

        await signUp.verifications.sendEmailCode()
    }

    const aoVerificarCodigo = async (evento: React.SubmitEvent<HTMLFormElement>) => {
        evento.preventDefault()

        await signUp.verifications.verifyEmailCode({ code: codigo.trim() })

        if (signUp.status === 'complete') {
            await signUp.finalize({
                navigate: ({ decorateUrl }) => {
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

    const erroGlobal = errors.global?.[0]

    const aguardandoCodigo =
        signUp.status === 'missing_requirements' &&
        signUp.unverifiedFields.includes('email_address') &&
        signUp.missingFields.length === 0

    if (aguardandoCodigo) {
        return (
            <div className="flex justify-center items-center my-5 px-5 min-h-[500px]">
                <div className="p-5 w-full max-w-[450px] bg-white">
                    <h1 id="tituloCadastro" className={CLASSES_TITULO_FORMULARIO}>
                    Verificar seu e-mail
                    </h1>
                    <p className={CLASSES_MENSAGEM_CODIGO}>Um código foi enviado para o seu email</p>

                    <form className={CLASSES_FORMULARIO_PADRAO} onSubmit={aoVerificarCodigo}>
                        <CampoInput
                            infoInput={{ label: 'Código', id: 'codigo', type: 'text', autoComplete: 'one-time-code', obrigatorio: false }}
                            classes={classesCadastro}
                            value={codigo}
                            onChange={setCodigo}
                            msgErro={errors.fields.code && errors.fields.code.message} />

                        {erroGlobal && (
                            <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                                {exibirMensagemErro(erroGlobal.code)}
                            </p>
                        )}

                        <BotaoSubmit
                            className={CLASSES_BOTAO_PRINCIPAL}
                            label={"Botão de confirmação do código enviado pelo email"}
                            disabled={fetchStatus === 'fetching'}
                            conteudo={"Verificar"}/>
                    </form>

                    <div className="flex flex-col items-center gap-3 mt-6">
                        <Botao
                            className={CLASSES_BOTAO_LINK_ACAO}
                            label={"Reenviar código para o email"}
                            onClick={() => signUp.verifications.sendEmailCode()}
                            conteudo={"Reenviar código"}
                        />
                        <Botao
                            className={CLASSES_BOTAO_SECUNDARIO_ACAO}
                            label={"Voltar para a página de cadastro"}
                            onClick={() => { signUp.reset(); setCodigo('')}}
                            conteudo={"Voltar"}
                        />
                    </div>
                </div>
            </div>
        )
    }
    return (
    <>
        <h1 id="tituloCadastro" className={CLASSES_TITULO_FORMULARIO}>Cadastrar usuário</h1>
        <form className={CLASSES_FORMULARIO_PADRAO} onSubmit={aoCadastrar} noValidate>
            <div className="grid grid-cols-2 gap-4 [@media(max-width:480px)]:grid-cols-1">
                <CampoInput
                    infoInput={{ label: 'Nome', id: 'nome', type: 'text', autoComplete: 'given-name' }}
                    classes={classesCadastro}
                    value={nome}
                    onChange={(valor) => { setNome(valor); corrigir('nome') }}
                    msgErro={ !corrigidos.nome && errors.fields.firstName && exibirMensagemErro(errors.fields.firstName.code) }/>

                <CampoInput
                    infoInput={{ label: 'Sobrenome', id: 'sobrenome', type: 'text', autoComplete: 'family-name' }}
                    classes={classesCadastro}
                    value={sobrenome}
                    onChange={(valor) => { setSobrenome(valor); corrigir('sobrenome') }}
                    msgErro={ !corrigidos.sobrenome && errors.fields.lastName && exibirMensagemErro(errors.fields.lastName.code) }/>
            </div>

            <CampoInput
                infoInput={{ label: 'Email', id: 'email', type: 'email', autoComplete: 'email' }}
                classes={classesCadastro}
                value={email}
                onChange={(valor) => { setEmail(valor); corrigir('email') }}
                msgErro={!corrigidos.email && errors.fields.emailAddress && exibirMensagemErro(errors.fields.emailAddress.code)} />

            <CampoInput
                infoInput={{ label: 'Senha', id: 'senha', type: 'password', autoComplete: 'new-password' }}
                classes={classesCadastro}
                value={senha}
                onChange={(valor) => { setSenha(valor); corrigir('senha') }}
                msgErro={!corrigidos.senha && errors.fields.password && exibirMensagemErro(errors.fields.password.code)} />

            <CampoInput
                infoInput={{ label: 'Confirmar senha', id: 'confirmarSenha', type: 'password', autoComplete: 'new-password' }}
                classes={classesCadastro}
                value={confirmarSenha}
                onChange={(valor) => { setConfirmarSenha(valor); setErroConfirmarSenha('') }}
                msgErro={erroConfirmarSenha} />

            {erroGlobal && (
                <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                    {exibirMensagemErro(erroGlobal.code)}
                </p>
            )}

            <BotaoSubmit
                className={CLASSES_BOTAO_PRINCIPAL}
                label={"Botão de confirmação de cadastro"}
                disabled={fetchStatus === 'fetching'}
                conteudo={"Cadastrar"}/>
        </form>
        <p className={CLASSES_RODAPE_FORMULARIO}>
            Já tem conta?{' '}
            <Link className={CLASSES_LINK_DESTAQUE} href="/login">
                Entrar
            </Link>
        </p>
    </>
    );
}
