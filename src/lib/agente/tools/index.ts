import { criarFerramentaAdicionarAoCarrinho } from "./adicionar-produto-carrinho";
import { ferramentaBuscarProdutos } from "./buscar-produtos-no-banco";
import { ferramentaConsultarPedidos } from "./consultar-meus-pedidos-no-banco";
import { criarFerramentaRemoverDoCarrinho } from "./remover-produto-do-carrinho";
import type { FerramentaDoAgente, ItemDoCarrinhoDoCliente } from "./tipos";
import { criarFerramentaVerCarrinho } from "./ver-carrinho";

export function criarFerramentas(itensDoCarrinho: ItemDoCarrinhoDoCliente[]) {
    const carrinhoDaRequisicao = itensDoCarrinho.map((item) => ({ ...item }));

    const todasAsFerramentas: FerramentaDoAgente[] = [
        ferramentaBuscarProdutos,
        ferramentaConsultarPedidos,
        criarFerramentaAdicionarAoCarrinho(carrinhoDaRequisicao),
        criarFerramentaRemoverDoCarrinho(carrinhoDaRequisicao),
        criarFerramentaVerCarrinho(carrinhoDaRequisicao),
    ];

    return {
        definicoes: todasAsFerramentas.map((ferramenta) => ferramenta.definicao),
        executores: Object.fromEntries(
            todasAsFerramentas.map((ferramenta) => [
                ferramenta.definicao.function.name,
                ferramenta.executar,
            ])
        ),
    };
}
