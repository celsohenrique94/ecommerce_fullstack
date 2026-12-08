'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";

import { CLASSES_CAMPO_PADRAO } from "@/app/admin/_components/classes-campo-formulario";
import { CLASSES_BOTAO_CADASTRO, CLASSES_FORMULARIO_ADMIN, CLASSES_PAINEL_BOTOES_ADMIN } from "@/app/admin/_components/classes-admin";
import { Botao } from "@/components/Botao";
import { BotaoSubmit } from "@/components/BotaoSubmit";
import { CampoInputSelect } from "@/components/CampoInputSelect";
import { EditarRegistroCategoria } from "@/lib/acoes/editar-categoria";

interface Categoria {
    id: number;
    nome: string;
    slug: string;
    url_banner: string | null;
}

interface CategoriaProps {
    categorias: Categoria[];
}

interface ErroFormulario {
    campo?: string;
    mensagem: string;
}

export function AlterarDadosCategoria({ categorias }: CategoriaProps) {
    const router = useRouter();

    const [categoriaSelecionadaId, setCategoriaSelecionadaId] = useState('');
    const [nomeCategoria, setNomeCategoria] = useState('');
    const [slugCategoria, setSlugCategoria] = useState('');
    const [urlBannerCategoria, setUrlBannerCategoria] = useState('');
    const [erroFormulario, setErroFormulario] = useState<ErroFormulario | null>(null);
    const [mensagemSucesso, setMensagemSucesso] = useState('');
    const [estaEnviando, setEstaEnviando] = useState(false);

    const infoInputSelectCategoria = {
        label: "Categoria",
        id: "categoria",
        placeholder: "Escolha uma categoria...",
        opcoes: categorias.map((categoria) => ({
            valor: categoria.id,
            texto: categoria.nome,
        })),
    };

    // O "original" é calculado a partir do id selecionado (não precisa de estado)
    const categoriaSelecionada =
        categorias.find((categoria) => String(categoria.id) === categoriaSelecionadaId) ?? null;

    const houveAlteracao =
        categoriaSelecionada !== null &&
        (nomeCategoria.trim() !== categoriaSelecionada.nome ||
            slugCategoria.trim() !== categoriaSelecionada.slug ||
            urlBannerCategoria.trim() !== (categoriaSelecionada.url_banner ?? ''));

    function aoSelecionarCategoria(idEscolhido: string) {
        setCategoriaSelecionadaId(idEscolhido);
        setErroFormulario(null);
        setMensagemSucesso('');

        const categoriaEscolhida = categorias.find(
            (categoria) => String(categoria.id) === idEscolhido
        );

        setNomeCategoria(categoriaEscolhida?.nome ?? '');
        setSlugCategoria(categoriaEscolhida?.slug ?? '');
        setUrlBannerCategoria(categoriaEscolhida?.url_banner ?? '');
    }

    async function aoEnviarFormulario(evento: React.SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();

        if (!categoriaSelecionada || !houveAlteracao || estaEnviando) return;

        setErroFormulario(null);
        setMensagemSucesso('');
        setEstaEnviando(true);

        try {
            const resultado = await EditarRegistroCategoria({
                categoriaSelecionada: {
                    id: categoriaSelecionada.id,
                    nome: nomeCategoria,
                    slug: slugCategoria,
                    url_banner: urlBannerCategoria,
                },
            });

            if (!resultado?.sucesso) {
                setErroFormulario({
                    campo: resultado && 'campo' in resultado ? resultado.campo : undefined,
                    mensagem: resultado?.erro ?? 'Erro ao editar a categoria.',
                });
                return;
            }

            setMensagemSucesso(
                resultado.alterado ? 'Categoria atualizada com sucesso!' : 'Nenhuma alteração foi feita.'
            );
            router.refresh(); // traz as props atualizadas
        } catch (erro) {
            console.error("Erro inesperado ao editar categoria:", erro);
            setErroFormulario({
                mensagem: "Não foi possível salvar as alterações. Tente novamente.",
            });
        } finally {
            setEstaEnviando(false);
        }
    }

    function obterErroDoCampo(nomeDoCampo: string) {
        return erroFormulario?.campo === nomeDoCampo ? erroFormulario.mensagem : '';
    }

    const erroGeral = erroFormulario && !erroFormulario.campo ? erroFormulario.mensagem : '';

    return (
        <form onSubmit={aoEnviarFormulario} className={CLASSES_FORMULARIO_ADMIN}>
            <CampoInputSelect
                infoInput={infoInputSelectCategoria}
                classes={CLASSES_CAMPO_PADRAO}
                value={categoriaSelecionadaId}
                onChange={aoSelecionarCategoria}
                msgErro="Selecione uma categoria"
            />

            {categoriaSelecionada && (
                <>
                    <div className={CLASSES_CAMPO_PADRAO.campo}>
                        <label htmlFor="nome" className={CLASSES_CAMPO_PADRAO.rotulo}>Nome</label>
                        <input
                            id="nome"
                            className={CLASSES_CAMPO_PADRAO.entrada}
                            value={nomeCategoria}
                            onChange={(e) => setNomeCategoria(e.target.value)}
                        />
                        <span className={CLASSES_CAMPO_PADRAO.mensagemErro}>{obterErroDoCampo('nome')}</span>
                    </div>

                    <div className={CLASSES_CAMPO_PADRAO.campo}>
                        <label htmlFor="slug" className={CLASSES_CAMPO_PADRAO.rotulo}>Slug</label>
                        <input
                            id="slug"
                            className={CLASSES_CAMPO_PADRAO.entrada}
                            value={slugCategoria}
                            onChange={(e) => setSlugCategoria(e.target.value)}
                        />
                        <span className={CLASSES_CAMPO_PADRAO.mensagemErro}>{obterErroDoCampo('slug')}</span>
                    </div>

                    <div className={CLASSES_CAMPO_PADRAO.campo}>
                        <label htmlFor="url_banner" className={CLASSES_CAMPO_PADRAO.rotulo}>URL do banner</label>
                        <input
                            id="url_banner"
                            className={CLASSES_CAMPO_PADRAO.entrada}
                            value={urlBannerCategoria}
                            onChange={(e) => setUrlBannerCategoria(e.target.value)}
                        />
                        <span className={CLASSES_CAMPO_PADRAO.mensagemErro}>{obterErroDoCampo('url_banner')}</span>
                    </div>
                </>
            )}

            {erroGeral && (
                <p className={CLASSES_CAMPO_PADRAO.mensagemErro} role="alert">
                    {erroGeral}
                </p>
            )}
            {mensagemSucesso && <p>{mensagemSucesso}</p>}

            <div className={CLASSES_PAINEL_BOTOES_ADMIN}>
                {categoriaSelecionada && (
                    <BotaoSubmit
                        className={CLASSES_BOTAO_CADASTRO}
                        conteudo={estaEnviando ? "Salvando..." : "Editar categoria"}
                        disabled={!houveAlteracao || estaEnviando} label={""}                    />
                )}
                <Botao
                    className={CLASSES_BOTAO_CADASTRO}
                    conteudo="Voltar"
                    onClick={() => router.push('/admin')}
                />
            </div>
        </form>
    );
}