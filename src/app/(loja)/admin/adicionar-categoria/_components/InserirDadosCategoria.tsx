'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";

import { CampoImagemAdmin } from "@/app/(loja)/admin/_components/CampoImagemAdmin";
import { CLASSES_CAMPO_PADRAO } from "@/app/(loja)/admin/_components/classes-campo-formulario";
import { CLASSES_BOTAO_CADASTRO, CLASSES_FORMULARIO_ADMIN, CLASSES_PAINEL_BOTOES_ADMIN } from "@/app/(loja)/admin/_components/classes-admin";
import { Botao } from "@/components/Botao";
import { BotaoSubmit } from "@/components/BotaoSubmit";
import { CampoInput, type CampoInputProps } from "@/components/CampoInput";
import { CLASSES_MENSAGEM_ERRO_FORMULARIO } from "@/components/classes-formulario";
import { inserirCategoriaNoBanco } from "@/lib/acoes/adicionar-categoria";

export function InserirDadosCategoria() {
    const router = useRouter();

    const [nomeCategoria, setNomeCategoria] = useState('');
    const [slugCategoria, setSlugCategoria] = useState('');
    const [urlBannerCategoria, setUrlBannerCategoria] = useState('');

    const [tentouEnviarFormulario, setTentouEnviarFormulario] = useState(false);
    const [erroDoServidor, setErroDoServidor] = useState<{ campo?: string; mensagem: string } | null>(null);
    const [estaEnviando, setEstaEnviando] = useState(false);

    const camposDoFormulario: CampoInputProps[] = [
        {
            infoInput: { label: "Nome", id: "nome", type: "text" },
            classes: CLASSES_CAMPO_PADRAO,
            value: nomeCategoria,
            onChange: setNomeCategoria,
            msgErro: "Informe o nome da categoria"
        },
        {
            infoInput: { label: "Slug (Ex: racoes)", id: "slug", type: "text" },
            classes: CLASSES_CAMPO_PADRAO,
            value: slugCategoria,
            onChange: setSlugCategoria,
            msgErro: "Informe o slug da categoria"
        }
    ];

    const aoEnviarFormulario = async (eventoEnvio: React.SubmitEvent<HTMLFormElement>) => {
        eventoEnvio.preventDefault();
        setTentouEnviarFormulario(true);
        setErroDoServidor(null);

        const existeCampoObrigatorioVazio =
            !nomeCategoria.trim() ||
            !slugCategoria.trim() ||
            !urlBannerCategoria.trim();

        if (existeCampoObrigatorioVazio) {
            return;
        }

        setEstaEnviando(true);

        const novaCategoria = {
            nome: nomeCategoria,
            slug: slugCategoria,
            url_banner: urlBannerCategoria,
        };

        try {
            const respostaServidor = await inserirCategoriaNoBanco({ novaCategoria });

            if (!respostaServidor.sucesso) {
                setErroDoServidor({
                    campo: respostaServidor.campo,
                    mensagem: respostaServidor.erro || "Erro ao cadastrar categoria."
                });
                return;
            }

            router.push("/admin");
        } catch {
            setErroDoServidor({
                mensagem: "Não foi possível cadastrar a categoria. Tente novamente.",
            });
        } finally {
            setEstaEnviando(false);
        }
    };

    return (
        <form onSubmit={aoEnviarFormulario} noValidate className={CLASSES_FORMULARIO_ADMIN}>
            {camposDoFormulario.map((campoFormulario) => (
                <CampoInput
                    key={campoFormulario.infoInput.id}
                    infoInput={campoFormulario.infoInput}
                    classes={campoFormulario.classes}
                    value={campoFormulario.value}
                    onChange={campoFormulario.onChange}
                    msgErro={tentouEnviarFormulario && campoFormulario.value.trim() === '' ? campoFormulario.msgErro : ''}
                />
            ))}

            <CampoImagemAdmin
                id="urlBanner"
                label="URL do banner"
                classes={CLASSES_CAMPO_PADRAO}
                value={urlBannerCategoria}
                onChange={setUrlBannerCategoria}
                pastaDestino="categorias"
                msgErro={tentouEnviarFormulario && urlBannerCategoria.trim() === '' ? "Informe a URL do banner" : ''}
            />

            {erroDoServidor && (
                <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                    {erroDoServidor.mensagem}
                </p>
            )}

            <div className={CLASSES_PAINEL_BOTOES_ADMIN}>
                <BotaoSubmit
                    className={CLASSES_BOTAO_CADASTRO}
                    label="Cadastrar nova categoria"
                    disabled={estaEnviando}
                    conteudo={estaEnviando ? "Salvando..." : "Cadastrar Categoria"}
                />
                <Botao
                    className={CLASSES_BOTAO_CADASTRO}
                    conteudo="Voltar"
                    onClick={() => router.push("/admin")}
                />
            </div>
        </form>
    );
}