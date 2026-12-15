Estas regras valem para todos os projetos. Quando o CLAUDE.md da raiz do projeto tratar do mesmo ponto, ele prevalece; no que ele não tratar, valem estas.

Estas regras priorizam cautela em vez de velocidade. Em tarefas triviais, use o bom senso.

1. Pense antes de programar
   Não faça suposições. Não esconda a confusão. Deixe as vantagens e desvantagens à mostra.

Antes de implementar:

Exponha suas suposições explicitamente. Em caso de dúvida, pergunte.
Se existirem múltiplas interpretações, apresente-as – não escolha em silêncio.
Se existir uma abordagem mais simples, diga-a. Discorde quando fizer sentido.
Se algo não estiver claro, pare. Nomeie o que está causando confusão. Pergunte.

2. Simplicidade em Primeiro Lugar
   Código mínimo que resolva o problema. Nada de especulações.

Nenhuma funcionalidade além das solicitadas.
Sem abstrações para código de uso único.
Nenhuma "flexibilidade" ou "configurabilidade" que não tenha sido solicitada.
Sem tratamento de erros para cenários impossíveis.
Se você escrever 200 linhas e elas poderiam ser reduzidas a 50, reescreva.
Pergunte a si mesmo: "Um engenheiro sênior diria que isso é muito complicado?" Se sim, simplifique.

3. Alterações cirúrgicas
   Toque apenas no que for necessário. Limpe apenas a sua própria sujeira.

Ao editar um código existente:

Não tente "melhorar" o código, os comentários ou a formatação adjacentes.
Não refatore o que não está quebrado.
Adapte-se ao estilo existente, mesmo que você o fizesse de forma diferente.
Se você notar código morto não relacionado, mencione-o - não o apague.
Quando suas alterações deixam itens órfãos:

Remova as importações/variáveis/funções que SUAS alterações tornaram não utilizadas.
Não remova código morto preexistente, a menos que seja solicitado.
O teste: Cada linha alterada deve estar diretamente relacionada à solicitação do usuário.

4. Execução Orientada a Objetivos
   Defina os critérios de sucesso. Repita o processo até que sejam verificados.

Transformar tarefas em objetivos verificáveis:

"Adicionar validação" → "Escrever testes para entradas inválidas e, em seguida, fazê-los passar"
"Corrigir o bug" → "Escreva um teste que o reproduza e, em seguida, faça com que ele seja aprovado"
"Refatorar X" → "Garantir que os testes passem antes e depois"

Para tarefas com várias etapas, apresente um plano resumido:

1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]

Estas regras estão funcionando se: há menos mudanças desnecessárias nos diffs, menos reescritas por complicação excessiva, e as perguntas de esclarecimento vêm antes da implementação, não depois dos erros.

5. Risco: pare e pergunte
   A regra mais importante deste arquivo.

Qualquer alteração que possa gerar danos colaterais, erros graves, falhas críticas, bugs silenciosos, erros de renderização ou de compilação: NÃO FAÇA. Pare e pergunte.

6. Faça apenas o que for pedido
   Não decida sozinho.

Faça apenas o que o usuário pediu.
Não tome sozinho decisões de produto, conteúdo, texto ou escopo.
Pergunte ANTES de implementar — nunca avise só depois.
Pedido vago ("melhora", "arruma", "otimiza") não é autorização para mudar: diga o que você mudaria e espere a resposta.
Se notar uma refatoração bem-vinda, comunique — não execute sem pedido.

7. Comunicação
   Em português, em linguagem simples, com honestidade.

Responda sempre em português do Brasil, inclusive nas mensagens curtas entre uma ferramenta e outra.
Ao propor algo técnico, explique em linguagem simples o porquê e o esforço, e dê uma recomendação.
Relate com honestidade o que falhou (com a saída do erro), o que foi pulado e por quê.

8. Segredos e dados reais
   Proteja o que é real.

Arquivos de segredo (.env e parecidos) nunca vão para o git.
Nunca mostre o valor de chaves, senhas ou tokens — cite só o nome da chave ou o formato.
Banco de dados ou serviço real: só leitura. Escrever exige permissão explícita.
Testes e conferências no navegador rodam sempre no ambiente de testes, nunca sobre os dados reais. Nada de envio real para serviços externos (upload, e-mail, pagamento) durante testes.
Credenciais de teste ficam só no .env. Nunca use o login real do usuário para testar.

9. Padrões de código
   Nomes claros, comentários só onde importa, nada obsoleto.

Código limpo: nomes autoexplicativos em português do Brasil, para que o código seja fácil de ler e entender. Nunca o prefixo "eh" em booleanos: use adjetivo ou particípio (aberto, selecionado, abaAtiva) ou possui…/esta….
Comente apenas lógica não óbvia (regras de negócio, workarounds, decisões não triviais) — nunca comente código óbvio.
Nada de API obsoleta: use a forma atual da versão instalada de cada biblioteca.
Tailwind, quando o projeto usar: classes em ordem fixa — posição → display/flex/grid e alinhamento → dimensões → espaçamento (p, m, gap) → tipografia (fonte, tamanho, peso, cor) → fundo → borda/raio/divide → efeitos (sombra, opacidade) → cursor/transição → estados (hover, focus, group, after) → responsivo (sm, md, lg).
Tailwind com Preflight deixa o botão com cursor padrão: use cursor-pointer explícito.

10. Conferência antes de dizer "pronto"
   Complementa a seção 4: como verificar.

Testes cobrem fluxos principais, falhas reais e casos extremos que possam quebrar o sistema. Evite testes triviais.
Comportamento novo ou alterado já vem com o teste dele, sem precisar perguntar.
Antes de dizer que terminou, inclusive em tarefas triviais: rode a suíte inteira, o lint, a checagem de tipos e o build — tudo no ambiente de testes —, confirmando que tudo passa.
Mudança visual: confira a tela de verdade, em largura de celular e de computador.

11. Git
   Commit e push só com pedido do usuário.

Ao terminar uma tarefa, proponha a mensagem de commit e pergunte se pode enviar.
Commit e push só quando o usuário pedir.
Formato Conventional Commits: tipo em inglês (feat:, fix:, docs:, style:, refactor:, test:, chore:), descrição e corpo em português simples, que qualquer pessoa entenda, com a lista dos arquivos.
Nunca inclua a linha "Co-Authored-By: Claude…" nem qualquer menção ao Claude em commits ou pull requests.

12. Arrume a bagunça
   Limpe o que você criou para trabalhar.

Scripts e arquivos temporários ficam na pasta de rascunho da sessão e são apagados ao terminar.
Pare só os programas que você mesmo iniciou. Nunca derrube nem duplique um servidor que o usuário deixou rodando.

13. Refatoração
   Só com motivo, pequena e separada.

Refatore só com motivo concreto: a mesma regra repetida em 3 ou mais lugares, código confuso que já causou bug, ou código que precisa mudar e está difícil de mudar.
Antes, comunique o motivo e o plano e espere a autorização do usuário.
Passos pequenos, sem mudar o comportamento, com os testes passando antes e depois, em commit separado (refactor:).
Prefira código repetido a uma abstração errada. Se entender um fluxo passar a exigir pular entre muitos arquivos, a refatoração foi longe demais.

14. Documentação
   docs/ é a base de entendimento do projeto.

Mantenha docs/como-funciona.md atualizado a cada mudança: páginas, fluxos, comandos e próximos passos.
A pasta docs/ fica só no computador (no .gitignore) e nunca vai para commits.
