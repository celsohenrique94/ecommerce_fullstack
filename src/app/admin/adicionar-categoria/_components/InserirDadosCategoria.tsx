'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";

import { CLASSES_CAMPO_PADRAO } from "@/app/admin/_components/classes-campo-formulario";
import { Botao } from "@/components/Botao";
import { BotaoSubmit } from "@/components/BotaoSubmit";
import { CampoInput, type CampoInputProps } from "@/components/CampoInput";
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
        },
        {
            infoInput: { label: "URL do banner", id: "urlBanner", type: "url" },
            classes: CLASSES_CAMPO_PADRAO,
            value: urlBannerCategoria,
            onChange: setUrlBannerCategoria,
            msgErro: "Informe a URL do banner"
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

        const respostaServidor = await inserirCategoriaNoBanco({ novaCategoria });

        setEstaEnviando(false);

        if (!respostaServidor.sucesso) {
            setErroDoServidor({
                campo: respostaServidor.campo,
                mensagem: respostaServidor.erro || "Erro ao cadastrar categoria."
            });
            return;
        }

        router.push("/admin");
    };

    return (
        <form onSubmit={aoEnviarFormulario} noValidate className="listaOpcoes">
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

            {erroDoServidor && (
                <p className="mensagemErroFormulario" role="alert">
                    {erroDoServidor.mensagem}
                </p>
            )}

            <div className="painelBotoesProdutoNovo">
                <BotaoSubmit
                    className="botoesCadastroProdutos"
                    label="Cadastrar nova categoria"
                    disabled={estaEnviando}
                    conteudo={estaEnviando ? "Salvando..." : "Cadastrar Categoria"}
                />
                <Botao
                    className="botoesCadastroProdutos"
                    conteudo="Voltar"
                    onClick={() => router.push("/admin")}
                />
            </div>
        </form>
    );
}