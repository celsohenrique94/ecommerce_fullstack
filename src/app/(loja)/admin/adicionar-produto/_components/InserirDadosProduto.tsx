'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";

import { CampoImagemAdmin } from "@/app/(loja)/admin/_components/CampoImagemAdmin";
import { CLASSES_CAMPO_DESCRICAO, CLASSES_CAMPO_PADRAO } from "@/app/(loja)/admin/_components/classes-campo-formulario";
import { CLASSES_BOTAO_CADASTRO, CLASSES_FORMULARIO_ADMIN, CLASSES_PAINEL_BOTOES_ADMIN } from "@/app/(loja)/admin/_components/classes-admin";
import { Botao } from "@/components/Botao";
import { BotaoSubmit } from "@/components/BotaoSubmit";
import { CampoInput, type CampoInputProps } from "@/components/CampoInput";
import { CampoInputSelect, type CampoSelectProps } from "@/components/CampoInputSelect";
import { CampoInputText, type CampoInputTextProps } from "@/components/CampoInputText";
import { CLASSES_MENSAGEM_ERRO_FORMULARIO } from "@/components/classes-formulario";
import { inserirProdutoNoBanco } from "@/lib/acoes/adicionar-produto";
import {
    descontoPercentualEhValido,
    MENSAGEM_DESCONTO_INVALIDO,
} from "@/lib/utils/preco";

import { CampoDetalhes } from "./CampoDetalhes";

type CampoFormularioTexto = CampoInputProps & { tipoCampo: "texto" };
type CampoFormularioDescricao = CampoInputTextProps & { tipoCampo: "descricao" };
type CampoFormularioSelect = CampoSelectProps & { tipoCampo: "select" };

type CampoFormulario = CampoFormularioTexto | CampoFormularioDescricao | CampoFormularioSelect;

interface Categoria {
    id: number;
    nome: string;
}

interface InserirDadosProdutoProps {
    categorias: Categoria[];
}

export function InserirDadosProduto({ categorias }: InserirDadosProdutoProps) {
    const router = useRouter();

    const [nomeProduto, setNomeProduto] = useState('');
    const [slugProduto, setSlugProduto] = useState('');
    const [descricaoProduto, setDescricaoProduto] = useState('');
    const [detalhesProduto, setDetalhesProduto] = useState<Record<string, string>>({});
    const [precoEmReais, setPrecoEmReais] = useState('');
    const [descontoPercentual, setDescontoPercentual] = useState('0');
    const [quantidadeEmEstoque, setQuantidadeEmEstoque] = useState('');
    const [urlImagemProduto, setUrlImagemProduto] = useState('');
    const [categoriaSelecionadaId, setCategoriaSelecionadaId] = useState('');

    const [tentouEnviarFormulario, setTentouEnviarFormulario] = useState(false);
    const [erroDoServidor, setErroDoServidor] = useState<{ campo?: string; mensagem: string } | null>(null);
    const [estaEnviando, setEstaEnviando] = useState(false);

    const camposDoFormulario: CampoFormulario[] = [
        {
            tipoCampo: "texto",
            infoInput: { label: "Nome", id: "produto", type: "text" },
            classes: CLASSES_CAMPO_PADRAO,
            value: nomeProduto,
            onChange: setNomeProduto,
            msgErro: "Informe o nome do produto"
        },
        {
            tipoCampo: "texto",
            infoInput: { label: "Slug (Ex: racao-cachorro)", id: "slug", type: "text" },
            classes: CLASSES_CAMPO_PADRAO,
            value: slugProduto,
            onChange: setSlugProduto,
            msgErro: "Informe o slug do produto"
        },
        {
            tipoCampo: "descricao",
            infoInput: {
                label: "Descrição",
                id: "descricao",
                rows: 5,
                maxLength: 500,
                placeholder: "Descreva as principais características e detalhes do produto..."
            },
            classes: CLASSES_CAMPO_DESCRICAO,
            value: descricaoProduto,
            onChange: setDescricaoProduto,
            msgErro: "Informe a descrição do produto"
        },
        {
            tipoCampo: "texto",
            infoInput: { label: "Preço (digite o valor em centavos)", id: "preco", type: "number" },
            classes: CLASSES_CAMPO_PADRAO,
            value: precoEmReais,
            onChange: setPrecoEmReais,
            msgErro: "Informe um preço válido"
        },
        {
            tipoCampo: "texto",
            infoInput: { label: "Desconto (%)", id: "desconto", type: "number" },
            classes: CLASSES_CAMPO_PADRAO,
            value: descontoPercentual,
            onChange: setDescontoPercentual,
            msgErro: MENSAGEM_DESCONTO_INVALIDO
        },
        {
            tipoCampo: "texto",
            infoInput: { label: "Estoque", id: "estoque", type: "number" },
            classes: CLASSES_CAMPO_PADRAO,
            value: quantidadeEmEstoque,
            onChange: setQuantidadeEmEstoque,
            msgErro: "Informe a quantidade em estoque"
        },
        {
            tipoCampo: "select",
            infoInput: {
                label: "Categoria",
                id: "categoria",
                placeholder: "Escolha uma categoria...",
                opcoes: categorias.map((categoria) => ({
                    valor: categoria.id,
                    texto: categoria.nome
                }))
            },
            classes: CLASSES_CAMPO_PADRAO,
            value: categoriaSelecionadaId,
            onChange: setCategoriaSelecionadaId,
            msgErro: "Selecione uma categoria"
        }
    ];

    const aoEnviarFormulario = async (eventoEnvio: React.SubmitEvent<HTMLFormElement>) => {
        eventoEnvio.preventDefault();
        setTentouEnviarFormulario(true);
        setErroDoServidor(null);

        const descontoEhValido =
            descontoPercentual.trim() !== '' &&
            descontoPercentualEhValido(Number(descontoPercentual));

        const existeCampoObrigatorioVazio =
            !nomeProduto.trim() ||
            !slugProduto.trim() ||
            !descricaoProduto.trim() ||
            !precoEmReais ||
            !descontoEhValido ||
            !quantidadeEmEstoque ||
            !urlImagemProduto.trim() ||
            !categoriaSelecionadaId ||
            Object.keys(detalhesProduto).length === 0;

        if (existeCampoObrigatorioVazio) {
            return;
        }

        setEstaEnviando(true);

        const novoProduto = {
            nome: nomeProduto,
            slug: slugProduto,
            descricao: descricaoProduto,
            detalhes: detalhesProduto,
            preco_centavos: Number(precoEmReais),
            desconto_percentual: Number(descontoPercentual),
            estoque: Number(quantidadeEmEstoque),
            url_imagem: urlImagemProduto,
            categoria_id: Number(categoriaSelecionadaId),
        };

        try {
            const respostaServidor = await inserirProdutoNoBanco({ novoProduto });

            if (!respostaServidor.sucesso) {
                setErroDoServidor({
                    campo: respostaServidor.campo,
                    mensagem: respostaServidor.erro || "Erro ao cadastrar produto."
                });
                return;
            }

            router.push("/admin");
        } catch {
            setErroDoServidor({
                mensagem: "Não foi possível cadastrar o produto. Tente novamente.",
            });
        } finally {
            setEstaEnviando(false);
        }
    };

    return (
        <form onSubmit={aoEnviarFormulario} noValidate className={CLASSES_FORMULARIO_ADMIN}>
            {camposDoFormulario.map((campoFormulario) => {
                if (campoFormulario.tipoCampo === "texto") {
                    const campoInvalido =
                        campoFormulario.infoInput.id === "desconto"
                            ? campoFormulario.value.trim() === '' ||
                              !descontoPercentualEhValido(Number(campoFormulario.value))
                            : campoFormulario.value.trim() === '';

                    return (
                        <CampoInput
                            key={campoFormulario.infoInput.id}
                            infoInput={campoFormulario.infoInput}
                            classes={campoFormulario.classes}
                            value={campoFormulario.value}
                            onChange={campoFormulario.onChange}
                            msgErro={tentouEnviarFormulario && campoInvalido ? campoFormulario.msgErro : ''}
                        />
                    );
                } else if (campoFormulario.tipoCampo === "descricao") {
                    return (
                        <CampoInputText
                            key={campoFormulario.infoInput.id}
                            infoInput={campoFormulario.infoInput}
                            classes={campoFormulario.classes}
                            value={campoFormulario.value}
                            onChange={campoFormulario.onChange}
                            msgErro={tentouEnviarFormulario && campoFormulario.value.trim() === '' ? campoFormulario.msgErro : ''}
                        />
                    );
                } else {
                    return (
                        <CampoInputSelect
                            key={campoFormulario.infoInput.id}
                            infoInput={campoFormulario.infoInput}
                            classes={campoFormulario.classes}
                            value={campoFormulario.value}
                            onChange={campoFormulario.onChange}
                            msgErro={tentouEnviarFormulario && campoFormulario.value === '' ? campoFormulario.msgErro : ''}
                        />
                    );
                }
            })}

            <CampoImagemAdmin
                id="urlImagem"
                label="URL da imagem"
                classes={CLASSES_CAMPO_PADRAO}
                value={urlImagemProduto}
                onChange={setUrlImagemProduto}
                msgErro={tentouEnviarFormulario && urlImagemProduto.trim() === '' ? "Informe a URL da imagem" : ''}
            />

            <CampoDetalhes
                classes={CLASSES_CAMPO_PADRAO}
                onChangeObjeto={setDetalhesProduto}
                msgErro={tentouEnviarFormulario && Object.keys(detalhesProduto).length === 0 ? "Adicione pelo menos um detalhe do produto" : ""}
            />

            {erroDoServidor && (
                <p className={CLASSES_MENSAGEM_ERRO_FORMULARIO} role="alert">
                    {erroDoServidor.mensagem}
                </p>
            )}

            <div className={CLASSES_PAINEL_BOTOES_ADMIN}>
                <BotaoSubmit
                    className={CLASSES_BOTAO_CADASTRO}
                    label="Cadastrar novo produto"
                    disabled={estaEnviando}
                    conteudo={estaEnviando ? "Salvando..." : "Cadastrar Produto"}
                />
                <Botao
                    className={CLASSES_BOTAO_CADASTRO}
                    conteudo="Voltar"
                    onClick={() => router.push('/admin')}
                />
            </div>
        </form>
    );
}