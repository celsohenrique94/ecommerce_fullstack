import { describe, expect, it } from "vitest";

import {
    calcularDistanciaEdicao,
    filtrarEOrdenarProdutos,
    normalizarTextoBusca,
} from "../busca-produtos";

const produtosBase = [
    {
        id: 1,
        nome: "Ração Premium para Gatos Adultos",
        descricao: "Alimento balanceado sabor salmão para felinos",
        categoria_id: 1,
        preco_centavos: 12000,
        desconto_percentual: 20, // efetivo: 9599
    },
    {
        id: 2,
        nome: "Antipulgas e Carrapatos Cães",
        descricao: "Proteção eficaz por 30 dias",
        categoria_id: 2,
        preco_centavos: 8990,
        desconto_percentual: 0, // efetivo: 8990
    },
    {
        id: 3,
        nome: "Aquário Completo 20L",
        descricao: "Ideal para peixes ornamentais de água doce",
        categoria_id: 3,
        preco_centavos: 24990,
        desconto_percentual: 10, // efetivo: 22499
    },
    {
        id: 4,
        nome: "Comedouro Inox",
        descricao: "Perfeito para servir ração seca ou úmida",
        categoria_id: 4,
        preco_centavos: 4500,
        desconto_percentual: 0, // efetivo: 4500
    },
];

const categoriasPorId = new Map<number, string>([
    [1, "Gatos"],
    [2, "Farmácia"],
    [3, "Aquarismo"],
    [4, "Acessórios"],
]);

describe("busca-produtos", () => {
    it("normaliza texto removendo acentos, pontuação e maiúsculas", () => {
        expect(normalizarTextoBusca("  Ração — Cães & Gatos!  ")).toBe("racao caes gatos");
    });

    it("calcula distância de Damerau-Levenshtein incluindo troca de letras adjacentes", () => {
        expect(calcularDistanciaEdicao("racoa", "racao")).toBe(1);
        expect(calcularDistanciaEdicao("rakao", "racao")).toBe(1);
        expect(calcularDistanciaEdicao("antipuglas", "antipulgas")).toBe(1);
    });

    it("encontra produtos ignorando acentos e com múltiplas palavras em qualquer ordem", () => {
        const resultado = filtrarEOrdenarProdutos(produtosBase, {
            termoBusca: "gato racao",
            categoriasPorId,
        });

        expect(resultado.map((produto) => produto.id)).toEqual([1]);
    });

    it("tolera pequenos erros de digitação (busca fuzzy)", () => {
        expect(
            filtrarEOrdenarProdutos(produtosBase, {
                termoBusca: "rakao",
                categoriasPorId,
            }).map((produto) => produto.id)
        ).toContain(1);

        expect(
            filtrarEOrdenarProdutos(produtosBase, {
                termoBusca: "antipuglas",
                categoriasPorId,
            }).map((produto) => produto.id)
        ).toEqual([2]);
    });

    it("prioriza correspondência no nome antes de correspondência apenas na descrição", () => {
        const resultado = filtrarEOrdenarProdutos(produtosBase, {
            termoBusca: "racao",
            categoriasPorId,
        });

        expect(resultado.map((produto) => produto.id)).toEqual([1, 4]);
    });

    it("ordena por menor preço e maior preço considerando o desconto ativo", () => {
        const menorPreco = filtrarEOrdenarProdutos(produtosBase, {
            ordenacao: "menor-preco",
        });
        expect(menorPreco.map((produto) => produto.id)).toEqual([4, 2, 1, 3]);

        const maiorPreco = filtrarEOrdenarProdutos(produtosBase, {
            ordenacao: "maior-preco",
        });
        expect(maiorPreco.map((produto) => produto.id)).toEqual([3, 1, 2, 4]);
    });

    it("ordena por maior desconto percentual", () => {
        const maiorDesconto = filtrarEOrdenarProdutos(produtosBase, {
            ordenacao: "maior-desconto",
        });

        expect(maiorDesconto.map((produto) => produto.id)).toEqual([1, 3, 4, 2]);
    });
});
