'use client'

import { useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useSignUp } from '@clerk/nextjs';

import { exibirMensagemErro } from '@/lib/utils/mensagem-erro';
import { Botao } from '@/components/Botao';
import { BotaoSubmit } from '@/components/BotaoSubmit';
import { CampoInput } from '@/components/CampoInput';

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

    const classesCadastro = {
        campo: 'campoCadastro',
        rotulo: 'rotuloFormulario',
        entrada: 'entradaFormulario',
        mensagemErro: 'mensagemErroFormulario',
    }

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

    const handleRegister = async (evento: React.SubmitEvent<HTMLFormElement>) => {
        
        evento.preventDefault()
        setErroConfirmarSenha('')

        if (senha !== confirmarSenha) { // Verifica se as senhas digitadas são iguais, caso contrário exibir uma mensagem de erro
            setErroConfirmarSenha(exibirMensagemErro('senhas_diferentes'))
            return
        }

        const { error } = await signUp.password({
            firstName: nome.trim(),
            lastName: sobrenome.trim(),
            emailAddress: email.trim(),
            password: senha,
        })
        
        setCorrigidos({}) // Usado na dinâmica de mensagens de erro, caso o usuário digite algo a mensagem some

        if (error) return // Se as informações inseridas forem incorretas, o Clerk retorna o erro.

        await signUp.verifications.sendEmailCode() // Se tudo ocorrer bem, envia um código de confirmação para o email
    }

    const handleVerify = async (evento: React.SubmitEvent<HTMLFormElement>) => {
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

    const waitingCode =
        signUp.status === 'missing_requirements' &&
        signUp.unverifiedFields.includes('email_address') &&
        signUp.missingFields.length === 0

    if (waitingCode) {
        return (
            <div className="paginaCadastro">
                <div className="blocoCadastro">
                    <h1 id="tituloCadastro" className="tituloFormulario">
                    Verificar seu e-mail
                    </h1>
                    <p className="mensagemCodigo">Um código foi enviado para o seu email</p>

                    <form className="formularioPadrao" onSubmit={handleVerify}>
                        <CampoInput
                            infoInput={{ label: 'Código', id: 'codigo', type: 'text', autoComplete: 'one-time-code', obrigatorio: false }}
                            classes={classesCadastro}
                            value={codigo}
                            onChange={setCodigo}
                            msgErro={errors.fields.code && errors.fields.code.message} />

                        <BotaoSubmit
                            className={"botaoPrincipal"}
                            label={"Botão de confirmação do código enviado pelo email"}
                            disabled={fetchStatus === 'fetching'}
                            conteudo={"Verificar"}/>
                    </form>

                    <div className="acoesVerificacaoCadastro">
                        <Botao
                            className={"botaoLinkAcao"}
                            label={"Reenviar código para o email"}
                            onClick={() => signUp.verifications.sendEmailCode()}
                            conteudo={"Reenviar código"}
                        />
                        <Botao
                            className={"botaoSecundarioAcao"}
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
        <h1 className="tituloFormulario">Cadastrar usuário</h1>
        <form className="formularioPadrao" onSubmit={handleRegister} noValidate>
            <div className="linhaNomeSobrenome">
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

            <BotaoSubmit
                className={"botaoPrincipal"}
                label={"Botão de confirmação de cadastro"}
                disabled={fetchStatus === 'fetching'}
                conteudo={"Cadastrar"}/>
        </form>
        <p className="rodapeFormulario">
            Já tem conta?{' '}
            <Link className="linkDestaque" href="/login">
                Entrar
            </Link>
        </p>
    </>
    );
}
