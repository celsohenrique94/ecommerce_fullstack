import { calcularPrecoComDesconto } from "./preco";

export type OrdenacaoCatalogo =
    | "padrao"
    | "menor-preco"
    | "maior-preco"
    | "maior-desconto";

export interface ProdutoBuscavel {
    id: number;
    nome: string;
    descricao?: string | null;
    categoria_id?: number;
    preco_centavos: number;
    desconto_percentual: number;
}

export interface OpcoesBuscaEOrdenacao {
    termoBusca?: string;
    ordenacao?: OrdenacaoCatalogo;
    padraoPorDesconto?: boolean;
    categoriasPorId?: ReadonlyMap<number, string>;
}

const PESO_NOME = 4;
const PESO_CATEGORIA = 2;
const PESO_DESCRICAO = 1;
const BONUS_FRASE_EXATA_NO_NOME = 20;

export function normalizarTextoBusca(texto: string): string {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

export function extrairTermosBusca(termo: string): string[] {
    const normalizado = normalizarTextoBusca(termo);
    return normalizado ? normalizado.split(" ") : [];
}

/**
 * Distância de Damerau-Levenshtein (cobre substituições, inserções, remoções e
 * trocas de letras adjacentes como "racoa" -> "racao").
 */
export function calcularDistanciaEdicao(origem: string, destino: string): number {
    const tamanhoOrigem = origem.length;
    const tamanhoDestino = destino.length;

    if (tamanhoOrigem === 0) return tamanhoDestino;
    if (tamanhoDestino === 0) return tamanhoOrigem;

    const matriz: number[][] = Array.from({ length: tamanhoOrigem + 1 }, () =>
        new Array<number>(tamanhoDestino + 1).fill(0)
    );

    for (let i = 0; i <= tamanhoOrigem; i++) matriz[i][0] = i;
    for (let j = 0; j <= tamanhoDestino; j++) matriz[0][j] = j;

    for (let i = 1; i <= tamanhoOrigem; i++) {
        for (let j = 1; j <= tamanhoDestino; j++) {
            const custo = origem[i - 1] === destino[j - 1] ? 0 : 1;
            let menor = Math.min(
                matriz[i - 1][j] + 1,
                matriz[i][j - 1] + 1,
                matriz[i - 1][j - 1] + custo
            );

            if (
                i > 1 &&
                j > 1 &&
                origem[i - 1] === destino[j - 2] &&
                origem[i - 2] === destino[j - 1]
            ) {
                menor = Math.min(menor, matriz[i - 2][j - 2] + 1);
            }

            matriz[i][j] = menor;
        }
    }

    return matriz[tamanhoOrigem][tamanhoDestino];
}

function obterToleranciaErros(tamanhoTermo: number): number {
    if (tamanhoTermo < 4) return 0;
    if (tamanhoTermo <= 6) return 1;
    return 2;
}

function pontuarTermoNoCampo(
    termo: string,
    textoNormalizado: string,
    palavras: string[],
    pesoCampo: number
): number {
    if (!textoNormalizado) return 0;

    let melhorPontuacao = 0;

    for (const palavra of palavras) {
        if (palavra === termo) {
            return pesoCampo * 10;
        }
        if (palavra.startsWith(termo)) {
            melhorPontuacao = Math.max(melhorPontuacao, pesoCampo * 7);
        }
    }

    if (melhorPontuacao > 0) return melhorPontuacao;

    if (termo.length >= 3 && textoNormalizado.includes(termo)) {
        return pesoCampo * 5;
    }

    const tolerancia = obterToleranciaErros(termo.length);
    if (tolerancia === 0) return 0;

    let menorDistancia = tolerancia + 1;

    for (const palavra of palavras) {
        if (Math.abs(palavra.length - termo.length) <= tolerancia) {
            const distancia = calcularDistanciaEdicao(termo, palavra);
            if (distancia < menorDistancia) {
                menorDistancia = distancia;
            }
        } else if (palavra.length > termo.length) {
            const prefixo = palavra.slice(0, termo.length);
            const distanciaPrefixo = calcularDistanciaEdicao(termo, prefixo);
            if (distanciaPrefixo < menorDistancia) {
                menorDistancia = distanciaPrefixo;
            }
        }
    }

    if (menorDistancia <= tolerancia) {
        return menorDistancia === 1 ? pesoCampo * 3 : pesoCampo * 2;
    }

    return 0;
}

function pontuarProduto(
    produto: ProdutoBuscavel,
    termos: string[],
    fraseNormalizada: string,
    nomeCategoria: string
): number {
    const nomeNormalizado = normalizarTextoBusca(produto.nome);
    const palavrasNome = nomeNormalizado ? nomeNormalizado.split(" ") : [];

    const categoriaNormalizada = normalizarTextoBusca(nomeCategoria);
    const palavrasCategoria = categoriaNormalizada ? categoriaNormalizada.split(" ") : [];

    const descricaoNormalizada = normalizarTextoBusca(produto.descricao ?? "");
    const palavrasDescricao = descricaoNormalizada ? descricaoNormalizada.split(" ") : [];

    let pontuacaoTotal = 0;

    for (const termo of termos) {
        const pontuacaoTermo = Math.max(
            pontuarTermoNoCampo(termo, nomeNormalizado, palavrasNome, PESO_NOME),
            pontuarTermoNoCampo(termo, categoriaNormalizada, palavrasCategoria, PESO_CATEGORIA),
            pontuarTermoNoCampo(termo, descricaoNormalizada, palavrasDescricao, PESO_DESCRICAO)
        );

        // Todos os termos digitados precisam casar em algum campo do produto.
        if (pontuacaoTermo === 0) {
            return 0;
        }

        pontuacaoTotal += pontuacaoTermo;
    }

    if (fraseNormalizada.length >= 2 && nomeNormalizado.includes(fraseNormalizada)) {
        pontuacaoTotal += BONUS_FRASE_EXATA_NO_NOME;
    }

    return pontuacaoTotal;
}

export function filtrarEOrdenarProdutos<T extends ProdutoBuscavel>(
    produtos: readonly T[],
    opcoes: OpcoesBuscaEOrdenacao = {}
): T[] {
    const {
        termoBusca = "",
        ordenacao = "padrao",
        padraoPorDesconto = false,
        categoriasPorId,
    } = opcoes;

    const fraseNormalizada = normalizarTextoBusca(termoBusca);
    const termos = extrairTermosBusca(termoBusca);

    const itensComPontuacao: { produto: T; pontuacao: number }[] = [];

    for (const produto of produtos) {
        if (termos.length === 0) {
            itensComPontuacao.push({ produto, pontuacao: 0 });
            continue;
        }

        const nomeCategoria =
            produto.categoria_id !== undefined
                ? categoriasPorId?.get(produto.categoria_id) ?? ""
                : "";
        const pontuacao = pontuarProduto(produto, termos, fraseNormalizada, nomeCategoria);

        if (pontuacao > 0) {
            itensComPontuacao.push({ produto, pontuacao });
        }
    }

    const obterPrecoEfetivo = (produto: T) =>
        calcularPrecoComDesconto(produto.preco_centavos, produto.desconto_percentual);

    const compararPorNome = (produtoA: T, produtoB: T) =>
        produtoA.nome.localeCompare(produtoB.nome, "pt-BR");

    if (ordenacao === "menor-preco") {
        itensComPontuacao.sort(
            (a, b) =>
                obterPrecoEfetivo(a.produto) - obterPrecoEfetivo(b.produto) ||
                compararPorNome(a.produto, b.produto)
        );
    } else if (ordenacao === "maior-preco") {
        itensComPontuacao.sort(
            (a, b) =>
                obterPrecoEfetivo(b.produto) - obterPrecoEfetivo(a.produto) ||
                compararPorNome(a.produto, b.produto)
        );
    } else if (ordenacao === "maior-desconto") {
        itensComPontuacao.sort(
            (a, b) =>
                b.produto.desconto_percentual - a.produto.desconto_percentual ||
                obterPrecoEfetivo(a.produto) - obterPrecoEfetivo(b.produto)
        );
    } else if (termos.length > 0) {
        itensComPontuacao.sort(
            (a, b) => b.pontuacao - a.pontuacao || compararPorNome(a.produto, b.produto)
        );
    } else if (padraoPorDesconto) {
        itensComPontuacao.sort(
            (a, b) => b.produto.desconto_percentual - a.produto.desconto_percentual
        );
    }

    return itensComPontuacao.map((item) => item.produto);
}
