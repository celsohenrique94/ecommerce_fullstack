// Limites do agente. Nenhum substitui as regras de negócio:
// o estoque continua sendo o limite real de quantidade e o checkout revalida tudo.

/** Maior quantidade que as colunas SmallInt do banco aceitam. */
export const QUANTIDADE_MAXIMA_POR_ITEM = 32_767;

/** Evita que um carrinho enviado pelo cliente cresça sem limite. */
export const MAXIMO_DE_ITENS_NO_CARRINHO = 50;

/** Padrão de produtos por página na busca. */
export const LIMITE_DE_PRODUTOS_POR_PAGINA = 6;

/** Teto para a busca não estourar o contexto do modelo. */
export const LIMITE_MAXIMO_DE_PRODUTOS_POR_PAGINA = 20;

/** Padrão de pedidos por página na consulta. */
export const LIMITE_DE_PEDIDOS_POR_PAGINA = 6;

/** Mensagens que o modelo recebe da conversa. */
export const MAXIMO_DE_MENSAGENS_NO_HISTORICO = 20;

/** Tamanho máximo de cada mensagem enviada pelo cliente. */
export const MAXIMO_DE_CARACTERES_POR_MENSAGEM = 4_000;

/** Rodadas de ferramentas permitidas por resposta. */
export const MAXIMO_DE_VOLTAS_COM_FERRAMENTAS = 5;
