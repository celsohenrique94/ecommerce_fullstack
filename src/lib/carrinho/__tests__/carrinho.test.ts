import { beforeEach, describe, expect, it } from "vitest";

import { usarCarrinho } from "../carrinho";

describe("carrinho", () => {
    beforeEach(() => {
        localStorage.clear();
        usarCarrinho.setState({ itens: [] });
    });

    it("adiciona um item novo com quantidade padrão 1", () => {
        usarCarrinho.getState().adicionarItem(10);

        expect(usarCarrinho.getState().itens).toEqual([{ id: 10, quantidade: 1 }]);
    });

    it("não duplica um item que já está no carrinho", () => {
        usarCarrinho.getState().adicionarItem(10, 2);
        usarCarrinho.getState().adicionarItem(10, 5);

        expect(usarCarrinho.getState().itens).toEqual([{ id: 10, quantidade: 2 }]);
    });

    it("aumenta a quantidade do item informado", () => {
        usarCarrinho.getState().adicionarItem(10);
        usarCarrinho.getState().aumentarQuantidade(10);

        expect(usarCarrinho.getState().itens).toEqual([{ id: 10, quantidade: 2 }]);
    });

    it("não diminui a quantidade abaixo de 1", () => {
        usarCarrinho.getState().adicionarItem(10);
        usarCarrinho.getState().diminuirQuantidade(10);

        expect(usarCarrinho.getState().itens).toEqual([{ id: 10, quantidade: 1 }]);
    });

    it("diminui a quantidade quando ela é maior que 1", () => {
        usarCarrinho.getState().adicionarItem(10, 3);
        usarCarrinho.getState().diminuirQuantidade(10);

        expect(usarCarrinho.getState().itens).toEqual([{ id: 10, quantidade: 2 }]);
    });

    it("remove apenas o item informado", () => {
        usarCarrinho.getState().adicionarItem(10);
        usarCarrinho.getState().adicionarItem(20);
        usarCarrinho.getState().removerItemCarrinho(10);

        expect(usarCarrinho.getState().itens).toEqual([{ id: 20, quantidade: 1 }]);
    });

    it("ignora operações sobre um id que não está no carrinho", () => {
        usarCarrinho.getState().adicionarItem(10, 2);

        usarCarrinho.getState().aumentarQuantidade(99);
        usarCarrinho.getState().diminuirQuantidade(99);
        usarCarrinho.getState().removerItemCarrinho(99);

        expect(usarCarrinho.getState().itens).toEqual([{ id: 10, quantidade: 2 }]);
    });

    it("define diretamente a quantidade de um item existente garantindo mínimo de 1", () => {
        usarCarrinho.getState().adicionarItem(10, 1);

        usarCarrinho.getState().definirQuantidade(10, 4);
        expect(usarCarrinho.getState().itens).toEqual([{ id: 10, quantidade: 4 }]);

        usarCarrinho.getState().definirQuantidade(10, 0);
        expect(usarCarrinho.getState().itens).toEqual([{ id: 10, quantidade: 1 }]);
    });
});
