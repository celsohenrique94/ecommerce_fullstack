import { buscarCategorias } from "@/lib/dados/categoria";
import { buscarProdutos } from "@/lib/dados/produto";

import { CampoBuscaInicial } from "./CampoBuscaInicial";

export async function BarraBuscaInicial() {
    const dados = await Promise.all([buscarProdutos(), buscarCategorias()]).catch((erro) => {
        console.error("Erro ao carregar sugestões da barra de busca:", erro);
        return null;
    });

    const produtos = dados
        ? dados[0].map((produto) => ({
              id: produto.id,
              nome: produto.nome,
              descricao: produto.descricao,
              slug: produto.slug,
              url_imagem: produto.url_imagem,
              preco_centavos: produto.preco_centavos,
              desconto_percentual: produto.desconto_percentual,
              categoria_id: produto.categoria_id,
          }))
        : [];

    const categorias = dados
        ? dados[1].map((categoria) => ({
              id: categoria.id,
              nome: categoria.nome,
          }))
        : [];

    return <CampoBuscaInicial produtos={produtos} categorias={categorias} />;
}
