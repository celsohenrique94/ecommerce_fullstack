---
description: Convenções do projeto PetShop Store, preferências de fluxo de trabalho e guardrails técnicos do stack (Next.js 16, React 19, Tailwind v4 sem preflight, Prisma e Windows).
---

# Regras do Projeto — PetShop Store

## Fluxo de Trabalho e Comunicação
- **Diretrizes comportamentais (`src/KARPATHY.md`):** antes de iniciar alterações de código, leia e siga os 4 princípios definidos em `src/KARPATHY.md` (pensar antes de programar, simplicidade em primeiro lugar, alterações cirúrgicas e execução orientada a objetivos — incluindo nomes autoexplicativos, comentários apenas em lógica não óbvia e testes cobrindo fluxos principais, falhas reais e casos extremos).
- **Alinhar antes de codar:** em novas funcionalidades, mudanças de UI/layout ou regras de negócio com ambiguidade, apresente opções e trade-offs de forma objetiva e aguarde confirmação antes de editar código.
- **Nunca executar `git commit`:** deixe sempre o commit para o usuário e entregue uma sugestão de mensagem de commit em português (pt-BR) ao final.
- **Alterações cirúrgicas:** não refatore código não relacionado, não exponha segredos do `.env` e preserve o comportamento das partes existentes.

## Convenções de Código (pt-BR)
- **Evitar `eh`/`Eh` em novos identificadores:** prefira nomes descritivos sem esse prefixo (ex.: `produtoEmPromocao`, `produtoIndisponivel`, `tamanhoMedio`, `usuarioPodeAvaliar`).
- **Tratamento de erros em serviços externos:** toda consulta ao banco (Prisma/PostgreSQL) ou API externa (ViaCEP, Cloudinary, Stripe) deve ter fallback amigável sem quebrar a renderização.
- **`"use cache"` (Next.js 16):** nunca coloque `try/catch` que retorna fallback *dentro* de uma função marcada com `"use cache"` — trate o erro no chamador para não cachear falhas transitórias do banco.

## Arquitetura e Stack
- **Route Groups:** o App Router separa `src/app/(loja)/` (com `Header` fixo + `Footer` via `EstruturaLoja`) e `src/app/(autenticacao)/` (layout neutro branco em `/login`, `/cadastro` e `/recuperar-senha`). Ao criar ou mover rotas, manter `src/app/not-found.tsx` (com `EstruturaLoja`) e `src/app/(loja)/not-found.tsx` (sem duplicar `Header`/`Footer`).
- **Tailwind CSS v4 sem preflight (`globals.css`):** declarar explicitamente `border-0` (ou `border-none`) e `cursor-pointer` em `<button>` customizados. Em `<input type="search">`, ocultar o botão nativo do navegador com `[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden`.
- **React 19 / ESLint:** não chamar `setState` dentro de `useEffect` para detectar hidratação no cliente; usar `useSyncExternalStore` diretamente no componente (sem extrair para helper com prefixo `usar*`).

## Edição de Arquivos no Windows (PowerShell 5.1)
- **Nunca usar `Get-Content` / `Set-Content` do PowerShell 5.1** para alterar arquivos `.ts`/`.tsx` com acentuação em português (corrompe UTF-8 em mojibake e grava BOM).
- Para edições em lote além de `edit_file`, usar `node` com leitura/escrita explícita em `'utf8'` e here-string de aspas simples (`@' ... '@`) para evitar que o PowerShell interpole `$1` ou variáveis.
