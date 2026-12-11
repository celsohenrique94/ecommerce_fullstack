1. Pense antes de programar
   Não faça suposições. Não esconda a confusão. Deixe as vantagens e desvantagens à mostra.

Antes de implementar:

Exponha suas suposições explicitamente. Em caso de dúvida, pergunte.
Se existirem múltiplas interpretações, apresente-as – não escolha em silêncio.
Se existir uma abordagem mais simples, diga-a. Questione-a quando necessário.
Se algo não estiver claro, pare. Nomeie o que está causando confusão. Pergunte.

2. Simplicidade em Primeiro Lugar
   Código mínimo que resolva o problema. Nada de especulações.

Nenhuma funcionalidade além das solicitadas.
Sem abstrações para código de uso único.
Nenhuma "flexibilidade" ou "configurabilidade" que não tenha sido solicitada.
Não há tratamento de erros para cenários impossíveis.
Se você escrever 200 linhas e elas poderiam ser reduzidas a 50, reescreva.
Pergunte a si mesmo: "Um engenheiro sênior diria que isso é muito complicado?" Se sim, simplifique.

3. Alterações cirúrgicas
   Toque apenas no que for necessário. Limpe apenas a sua própria sujeira.

Ao editar um código existente:

Não tente "melhorar" o código, os comentários ou a formatação adjacentes.
Não refatore o que não está quebrado.
Adapte-se ao estilo existente, mesmo que você o fizesse de forma diferente.
Se você notar código morto não relacionado, mencione-o - não o apague.
Quando suas alterações criam arquivos órfãos:

Remova as importações/variáveis/funções que SUAS alterações tornaram não utilizadas.
Não remova código morto preexistente, a menos que seja solicitado.
O teste: Cada linha alterada deve estar diretamente relacionada à solicitação do usuário.

4. Execução Orientada a Objetivos
   Defina os critérios de sucesso. Repita o processo até que sejam verificados.

Transformar tarefas em objetivos verificáveis:

"Adicionar validação" → "Escrever testes para entradas inválidas e, em seguida, fazê-los passar"
"Corrigir o bug" → "Escreva um teste que o reproduza e, em seguida, faça com que ele seja aprovado"
"Refatorar X" → "Garantir que os testes passem antes e depois"
"Código limpo" → "Use nomes autoexplicativos e comente apenas lógica não óbvia (regras de negócio, workarounds, decisões não triviais) — nunca comente código óbvio."
"Adicionar teste" → "Cobrir fluxos principais, falhas reais e casos extremos que possam quebrar o sistema — e rodar a suíte confirmando que todos passam."


Para tarefas com várias etapas, apresente um plano resumido:

1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
