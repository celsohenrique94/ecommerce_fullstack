'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";

import { CampoImagemAdmin } from "@/app/(loja)/admin/_components/CampoImagemAdmin";
import { CLASSES_CAMPO_DESCRICAO, CLASSES_CAMPO_PADRAO } from "@/app/(loja)/admin/_components/classes-campo-formulario";
import { CLASSES_BOTAO_CADASTRO, CLASSES_FORMULARIO_ADMIN, CLASSES_PAINEL_BOTOES_ADMIN } from "@/app/(loja)/admin/_components/classes-admin";
import { CampoDetalhes } from "@/app/(loja)/admin/adicionar-produto/_components/CampoDetalhes";
import { Botao } from "@/components/Botao";
import { BotaoSubmit } from "@/components/BotaoSubmit";
import { CampoInput } from "@/components/CampoInput";
import { CampoInputSelect } from "@/components/CampoInputSelect";
import { CampoInputText } from "@/components/CampoInputText";
import { EditarRegistroProduto } from "@/lib/acoes/editar-produto";
import {
    descontoPercentualEhValido,
    MENSAGEM_DESCONTO_INVALIDO,
} from "@/lib/utils/preco";

interface Categoria {
    id: number;
    nome: string;
}

interface Produto {
    id: number;
    nome: string;
    slug: string;
    descricao: string;
    detalhes: unknown;
    preco_centavos: number;
    desconto_percentual: number;
    estoque: number;
    url_imagem: string;
    categoria_id: number;
    ativo: boolean;
}

interface ProdutoProps {
    produtos: Produto[];
    categorias: Categoria[];
}

interface ErroFormulario {
    campo?: string;
    mensagem: string;
}

function normalizarDetalhes(detalhes: unknown): Record<string, string> {
    if (!detalhes || typeof detalhes !== "object" || Array.isArray(detalhes)) {
        return {};
    }

    return Object.fromEntries(
        Object.entries(detalhes).map(([chave, valor]) => [chave, String(valor)])
    );
}

function detalhesSaoIguais(
    detalhesAtualizados: Record<string, string>,
    detalhesOriginais: Record<string, string>
): boolean {
    const chavesAtualizadas = Object.keys(detalhesAtualizados).sort();
    const chavesOriginais = Object.keys(detalhesOriginais).sort();

    const mesmasChaves =
        chavesAtualizadas.length === chavesOriginais.length &&
        chavesAtualizadas.every((chave) => chavesOriginais.includes(chave));

    if (!mesmasChaves) return false;

    return chavesAtualizadas.every(
        (chave) => detalhesAtualizados[chave] === detalhesOriginais[chave]
    );
}

export function AlterarDadosProduto({ produtos, categorias }: ProdutoProps) {
    const router = useRouter();

    const [produtoSelecionadoId, setProdutoSelecionadoId] = useState('');
    const [nomeProduto, setNomeProduto] = useState('');
    const [slugProduto, setSlugProduto] = useState('');
    const [descricaoProduto, setDescricaoProduto] = useState('');
    const [detalhesProduto, setDetalhesProduto] = useState<Record<string, string>>({});
    const [precoEmCentavos, setPrecoEmCentavos] = useState('');
    const [descontoPercentual, setDescontoPercentual] = useState('0');
    const [estoque, setEstoque] = useState('');
    const [urlImagemProduto, setUrlImagemProduto] = useState('');
    const [categoriaSelecionadaId, setCategoriaSelecionadaId] = useState('');
    const [situacaoProduto, setSituacaoProduto] = useState('1');
    const [erroFormulario, setErroFormulario] = useState<ErroFormulario | null>(null);
    const [mensagemSucesso, setMensagemSucesso] = useState('');
    const [estaEnviando, setEstaEnviando] = useState(false);

    const infoInputSelectProduto = {
        label: "Produto",
        id: "produto",
        placeholder: "Escolha um produto...",
        opcoes: produtos.map((produto) => ({
            valor: produto.id,
            texto: produto.nome,
        })),
    };

    const infoInputSelectCategoria = {
        label: "Categoria",
        id: "categoria",
        placeholder: "Escolha uma categoria...",
        opcoes: categorias.map((categoria) => ({
            valor: categoria.id,
            texto: categoria.nome,
        })),
    };

    const infoInputSelectSituacao = {
        label: "Situação",
        id: "ativo",
        opcoes: [
            { valor: 1, texto: "Ativo" },
            { valor: 0, texto: "Inativo" },
        ],
    };

    const produtoSelecionado =
        produtos.find((produto) => String(produto.id) === produtoSelecionadoId) ?? null;

    const detalhesOriginais = produtoSelecionado
        ? normalizarDetalhes(produtoSelecionado.detalhes)
        : {};

    const houveAlteracao =
        produtoSelecionado !== null &&
        (nomeProduto.trim() !== produtoSelecionado.nome ||
            slugProduto.trim() !== produtoSelecionado.slug ||
            descricaoProduto.trim() !== produtoSelecionado.descricao ||
            !detalhesSaoIguais(detalhesProduto, detalhesOriginais) ||
            Number(precoEmCentavos) !== produtoSelecionado.preco_centavos ||
            descontoPercentual.trim() !== String(produtoSelecionado.desconto_percentual) ||
            Number(estoque) !== produtoSelecionado.estoque ||
            urlImagemProduto.trim() !== produtoSelecionado.url_imagem ||
            Number(categoriaSelecionadaId) !== produtoSelecionado.categoria_id ||
            (situacaoProduto === '1') !== produtoSelecionado.ativo);

    function aoSelecionarProduto(idEscolhido: string) {
        setProdutoSelecionadoId(idEscolhido);
        setErroFormulario(null);
        setMensagemSucesso('');

        const produtoEscolhido = produtos.find(
            (produto) => String(produto.id) === idEscolhido
        );

        if (!produtoEscolhido) return;

        setNomeProduto(produtoEscolhido.nome);
        setSlugProduto(produtoEscolhido.slug);
        setDescricaoProduto(produtoEscolhido.descricao);
        setDetalhesProduto(normalizarDetalhes(produtoEscolhido.detalhes));
        setPrecoEmCentavos(String(produtoEscolhido.preco_centavos));
        setDescontoPercentual(String(produtoEscolhido.desconto_percentual));
        setEstoque(String(produtoEscolhido.estoque));
        setUrlImagemProduto(produtoEscolhido.url_imagem);
        setCategoriaSelecionadaId(String(produtoEscolhido.categoria_id));
        setSituacaoProduto(produtoEscolhido.ativo ? '1' : '0');
    }

    async function aoEnviarFormulario(evento: React.SubmitEvent<HTMLFormElement>) {
        evento.preventDefault();

        if (!produtoSelecionado || !houveAlteracao || estaEnviando) return;

        if (
            descontoPercentual.trim() === '' ||
            !descontoPercentualEhValido(Number(descontoPercentual))
        ) {
            setErroFormulario({
                campo: 'desconto_percentual',
                mensagem: MENSAGEM_DESCONTO_INVALIDO,
            });
            setMensagemSucesso('');
            return;
        }

        setErroFormulario(null);
        setMensagemSucesso('');
        setEstaEnviando(true);

        try {
            const resultado = await EditarRegistroProduto({
                produtoSelecionado: {
                    id: produtoSelecionado.id,
                    nome: nomeProduto,
                    slug: slugProduto,
                    descricao: descricaoProduto,
                    detalhes: detalhesProduto,
                    preco_centavos: Number(precoEmCentavos),
                    desconto_percentual: Number(descontoPercentual),
                    estoque: Number(estoque),
                    url_imagem: urlImagemProduto,
                    categoria_id: Number(categoriaSelecionadaId),
                    ativo: situacaoProduto === '1',
                },
            });

            if (!resultado?.sucesso) {
                setErroFormulario({
                    campo: resultado && 'campo' in resultado ? resultado.campo : undefined,
                    mensagem: resultado?.erro ?? 'Erro ao editar o produto.',
                });
                return;
            }

            setMensagemSucesso(
                resultado.alterado ? 'Produto atualizado com sucesso!' : 'Nenhuma alteração foi feita.'
            );
            router.refresh();
        } catch (erro) {
            console.error("Erro inesperado ao editar produto:", erro);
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
        <form onSubmit={aoEnviarFormulario} noValidate className={CLASSES_FORMULARIO_ADMIN}>
            <CampoInputSelect
                infoInput={infoInputSelectProduto}
                classes={CLASSES_CAMPO_PADRAO}
                value={produtoSelecionadoId}
                onChange={aoSelecionarProduto}
            />

            {produtoSelecionado && (
                <>
                    <CampoInput
                        infoInput={{ label: "Nome", id: "nome", type: "text" }}
                        classes={CLASSES_CAMPO_PADRAO}
                        value={nomeProduto}
                        onChange={setNomeProduto}
                        msgErro={obterErroDoCampo('nome')}
                    />

                    <CampoInput
                        infoInput={{ label: "Slug (Ex: racao-cachorro)", id: "slug", type: "text" }}
                        classes={CLASSES_CAMPO_PADRAO}
                        value={slugProduto}
                        onChange={setSlugProduto}
                        msgErro={obterErroDoCampo('slug')}
                    />

                    <CampoInputText
                        infoInput={{
                            label: "Descrição",
                            id: "descricao",
                            rows: 5,
                            maxLength: 500,
                            placeholder: "Descreva as principais características e detalhes do produto...",
                        }}
                        classes={CLASSES_CAMPO_DESCRICAO}
                        value={descricaoProduto}
                        onChange={setDescricaoProduto}
                        msgErro={obterErroDoCampo('descricao')}
                    />

                    <CampoInput
                        infoInput={{ label: "Preço (em centavos)", id: "preco", type: "number" }}
                        classes={CLASSES_CAMPO_PADRAO}
                        value={precoEmCentavos}
                        onChange={setPrecoEmCentavos}
                        msgErro={obterErroDoCampo('preco_centavos')}
                    />

                    <CampoInput
                        infoInput={{ label: "Desconto (%)", id: "desconto_percentual", type: "number" }}
                        classes={CLASSES_CAMPO_PADRAO}
                        value={descontoPercentual}
                        onChange={setDescontoPercentual}
                        msgErro={obterErroDoCampo('desconto_percentual')}
                    />

                    <CampoInput
                        infoInput={{ label: "Estoque", id: "estoque", type: "number" }}
                        classes={CLASSES_CAMPO_PADRAO}
                        value={estoque}
                        onChange={setEstoque}
                        msgErro={obterErroDoCampo('estoque')}
                    />

                    <CampoImagemAdmin
                        id="url_imagem"
                        label="URL da imagem"
                        classes={CLASSES_CAMPO_PADRAO}
                        value={urlImagemProduto}
                        onChange={setUrlImagemProduto}
                        pastaDestino="produtos"
                        msgErro={obterErroDoCampo('url_imagem')}
                    />

                    <CampoInputSelect
                        infoInput={infoInputSelectCategoria}
                        classes={CLASSES_CAMPO_PADRAO}
                        value={categoriaSelecionadaId}
                        onChange={setCategoriaSelecionadaId}
                        msgErro={obterErroDoCampo('categoria_id')}
                    />

                    <CampoInputSelect
                        infoInput={infoInputSelectSituacao}
                        classes={CLASSES_CAMPO_PADRAO}
                        value={situacaoProduto}
                        onChange={setSituacaoProduto}
                        msgErro={obterErroDoCampo('ativo')}
                    />

                    {/* A key força remontagem ao trocar de produto para reinicializar o estado interno sem useEffect. */}
                    <CampoDetalhes
                        key={produtoSelecionado.id}
                        classes={CLASSES_CAMPO_PADRAO}
                        detalhesIniciais={detalhesOriginais}
                        onChangeObjeto={setDetalhesProduto}
                        msgErro={obterErroDoCampo('detalhes')}
                    />
                </>
            )}

            {erroGeral && (
                <p className={CLASSES_CAMPO_PADRAO.mensagemErro} role="alert">
                    {erroGeral}
                </p>
            )}
            {mensagemSucesso && <p role="status">{mensagemSucesso}</p>}

            <div className={CLASSES_PAINEL_BOTOES_ADMIN}>
                {produtoSelecionado && (
                    <BotaoSubmit
                        className={CLASSES_BOTAO_CADASTRO}
                        label="Editar produto"
                        conteudo={estaEnviando ? "Salvando..." : "Editar produto"}
                        disabled={!houveAlteracao || estaEnviando}
                    />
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
