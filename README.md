# Facilita Med · Controle de Pix

Aplicação web responsiva (mobile-first) para controlar transferências Pix, separando três coisas que costumam se misturar:

- o que **entra do salário**;
- o que **sai do salário** (gastos pessoais);
- o que é **gasto do negócio**, no nosso caso a **marcenaria**.

A ideia é que qualquer pessoa consiga usar: a marcenaria é só o exemplo. Na engrenagem ⚙, cada um troca o nome do negócio (Borracharia, Oficina, Loja…) e o 3º tipo de Pix, o card e a aba passam a usar esse nome.

## Stack

| Parte | Tecnologia |
|---|---|
| Interface | React + Vite |
| Estilo | Tailwind CSS |
| Ícones | Lucide Icons |
| Dados (agora) | IndexedDB (offline primeiro), PWA |
| Nuvem | Supabase (Postgres + Auth), sem backend próprio: regras e segurança ficam no banco (RLS, constraints e triggers) |

## Regras de negócio

O sistema trabalha com **exatamente 3 tipos** de movimentação Pix:

| Tipo | O que é | Efeito no saldo pessoal | Efeito na marcenaria |
|---|---|---|---|
| **Meu Salário** | Entrada pessoal | Soma | Nenhum |
| **Saída do Meu Salário** | Despesa pessoal | Subtrai | Nenhum |
| **Gasto da Marcenaria** | Despesa operacional | **Não mexe**, a não ser que a opção abaixo esteja marcada | Soma em "Total Gasto Marcenaria" |

**Pago com o salário pessoal:** quando um gasto da marcenaria é marcado com "Descontar este valor do meu salário pessoal", ele conta **nos dois lugares**: no total da marcenaria e no saldo pessoal.

### Cálculos dos cards

Todos os totais respeitam o mês/ano selecionado.

- **Total Recebido (Salário)** = soma dos Pix "Meu Salário"
- **Total Saídas Pessoais** = soma das "Saídas do Meu Salário" + gastos da marcenaria marcados para descontar do salário
- **Total Gasto Marcenaria** = soma de todos os gastos da marcenaria
- **Saldo Pessoal Atual** = Total Recebido − Total Saídas Pessoais

## Interface (mobile-first)

### 1. Topo e resumo

- Card principal em destaque: **Saldo Pessoal Atual**.
- Cards secundários lado a lado: **Total Recebido (Salário)**, **Total Saídas Pessoais** e **Total Gasto Marcenaria**.
- Seletor rápido de **mês/ano**, que filtra os totais e o extrato.

### 2. Botão "+ Novo Pix"

Botão flutuante (FAB) ou fixo na parte de baixo da tela no celular. Abre um modal ou gaveta limpa para lançar rápido.

| Campo | Como funciona |
|---|---|
| Tipo de Pix | Botões de seleção com cores diferentes: **verde** para Meu Salário, **vermelho/laranja** para Saída do Salário, **âmbar/azul** para Gasto da Marcenaria |
| Valor | Máscara de moeda BRL (`R$ 0,00`) |
| Descrição / Destinatário | Ex.: "Compra de MDF", "Mercado", "Pagamento Quinzena" |
| Data | Padrão: data e hora atual |
| Descontar do salário | Checkbox que **só aparece** quando o tipo é Gasto da Marcenaria: "Descontar este valor do meu salário pessoal" |

### 3. Extrato e filtros

- Lista em ordem cronológica com ícone, descrição, data/hora, badge da categoria e valor formatado.
- Abas de filtro rápido: **Todos**, **Meu Salário**, **Saídas Salário**, **Marcenaria**.
- Editar ou excluir cada lançamento.
- Botão para **exportar em CSV** o extrato filtrado.

## Persistência de dados (offline primeiro)

O app grava e lê **sempre no aparelho** (IndexedDB), com ou sem internet. A sincronização com o servidor acontece por trás, sem a tela esperar.

| Arquivo | Papel |
|---|---|
| `src/services/localTransactionsStore.js` | CRUD local no IndexedDB; cada alteração entra na fila de envio (outbox) |
| `src/services/syncEngine.js` | Envia a fila e baixa o que mudou no servidor |
| `src/services/supabaseRemote.js` | Adaptador do Supabase (`push`, `pull` e o nome do negócio) |
| `src/services/settingsStore.js` | Nome do negócio, salvo no aparelho e sincronizado |
| `src/services/index.js` | Liga as peças; sem `.env.local`, o adaptador fica `null` (só local) |
| `src/hooks/useTransactions.js` | Estado React: lista, métodos e status da sincronização |

Métodos usados pelas telas (todos assíncronos):

| Método | Faz o quê |
|---|---|
| `getTransactions()` | Lista os lançamentos ativos |
| `addTransaction(dados)` | Cria um lançamento |
| `updateTransaction(id, dados)` | Edita um lançamento |
| `deleteTransaction(id)` | Exclui (exclusão lógica, com `deletedAt`, para chegar aos outros aparelhos) |

Cada lançamento guarda: `id` (UUID gerado no aparelho), tipo, valor em centavos, descrição, data/hora, se foi descontado do salário (só gasto do negócio), `createdAt`, `updatedAt` e `deletedAt`.

### Como a sincronização funciona

- **Quando roda:** ao abrir o app, ao voltar para ele, quando a internet volta, depois de cada alteração e a cada 60 s.
- **Envio:** manda os registros da outbox (upsert por `id`, então reenviar não duplica).
- **Recebimento:** pede ao servidor o que mudou depois do último cursor e grava no aparelho.
- **Conflito:** vence o `updatedAt` mais recente.
- **iPhone:** o Safari não sincroniza com o app fechado; o que ficou pendente sobe na próxima vez que o app abrir com internet.

Contrato do adaptador remoto:

| Método | Faz o quê |
|---|---|
| `push(records)` | Grava os registros (upsert por `id`) |
| `pull(cursor)` | Devolve `{ records, cursor }` com o que mudou depois de `cursor` (`null` = tudo). O cursor vem do relógio do servidor |

## Roadmap

- [x] Cards de resumo + seletor de mês/ano
- [x] Modal "+ Novo Pix" com máscara de moeda
- [x] Extrato com abas, edição e exclusão
- [x] Exportar extrato filtrado em CSV
- [x] PWA instalável e dados offline com fila de sincronização
- [x] Adaptador remoto do Supabase (tabelas, RLS, triggers e login por código)
- [x] Nome do negócio editável ("Marcenaria" vira o que a pessoa quiser)
- [ ] Criar o projeto no Supabase e publicar com HTTPS ([passo a passo](docs/SUPABASE.md))
- [ ] Relatório inteligente (resumos e alertas automáticos sobre os gastos)

## Pontos para alinharmos

1. **Nome da opção:** o prompt usa duas versões, "Pago com meu salário pessoal" e "Descontar este valor do meu salário pessoal". Vale escolher uma.
2. **Saldo do mês ou acumulado:** os totais filtram pelo mês, mas "Saldo Pessoal **Atual**" pode querer dizer o saldo acumulado até hoje.
3. **Cor da marcenaria:** azul separa melhor do vermelho e do verde para quem é daltônico. Âmbar fica parecido com o laranja da saída.

## Como trabalhar juntos

1. Crie uma branch para cada tarefa: `git checkout -b feat/nome-da-tarefa`.
2. Faça commits pequenos e abra um Pull Request para a `main`.
3. O outro revisa antes de juntar.

Para rodar o projeto (React + Vite):

```bash
npm install
npm run dev
```

Para ligar a nuvem, siga [docs/SUPABASE.md](docs/SUPABASE.md): criar o projeto, rodar o SQL de `supabase/migrations/` e preencher o `.env.local` a partir do `.env.example`.

| Script | Faz o quê |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes (Vitest) |
| `npm run lint` | Lint (oxlint) |
| `npm run build` | Build de produção |
| `npm run generate-pwa-assets` | Gera os ícones do PWA a partir de `public/logo.svg` |

### Estrutura

```text
src/
├── domain/         # regras puras: tipos de Pix, cálculo dos cards, filtro por mês
├── lib/            # utilitários (formatação e parsing de BRL)
├── services/       # IndexedDB local, fila de envio, sincronização e adaptador do Supabase
├── hooks/          # useTransactions (dados + status de sync), useOnlineStatus
├── test/           # utilitários de teste (servidor falso, store em memória)
└── components/     # telas e componentes de UI
```

Valores são guardados em **centavos** (inteiro) para evitar erro de arredondamento. Datas em ISO; o filtro de mês usa o fuso local.

<details>
<summary>Prompt original do projeto</summary>

```text
Crie uma aplicação web responsiva com abordagem Mobile-First para controle financeiro de transferências Pix, usando React, Vite, Tailwind CSS e Lucide Icons.

### Regras de Negócio e Categorias
O sistema deve operar com exatamente 3 tipos de movimentação Pix:
1. Meu Salário (Entrada Pessoal): Soma ao "Saldo Pessoal Disponível".
2. Saída do Meu Salário (Despesa Pessoal): Subtrai do "Saldo Pessoal Disponível".
3. Gasto da Marcenaria (Despesa Operacional): Registra o custo da oficina em um indicador separado ("Total Gasto Marcenaria") e não deve abater do "Saldo Pessoal Disponível" (a menos que eu marque uma opção explícita "Pago com meu salário pessoal", que nesse caso registra nos dois).

### Estrutura da Interface (Mobile-First)
1. Header & Resumo (Cards no topo):
   - Card principal em destaque: Saldo Pessoal Atual (Entradas de Salário - Saídas do Salário).
   - Cards secundários lado a lado: Total Recebido (Salário), Total Saídas Pessoais e Total Gasto Marcenaria.
   - Seletor rápido de mês/ano para filtrar os totais e o extrato.

2. Botão de Ação Rápida (FAB ou botão fixo inferior no mobile):
   - "+ Novo Pix" que abre um modal/drawer limpo para lançamento rápido.
   - Campos do formulário:
     - Tipo de Pix (Botões de seleção visual rápida com cores distintas: Verde para Meu Salário, Vermelho/Laranja para Saída do Salário, Âmbar/Azul para Gasto da Marcenaria).
     - Valor (com máscara de moeda BRL R$ 0,00).
     - Descrição / Destinatário (ex: "Compra de MDF", "Mercado", "Pagamento Quinzena").
     - Data (padrão: data e hora atual).
     - Checkbox condicional (aparece apenas se selecionar "Gasto da Marcenaria"): "Descontar este valor do meu salário pessoal".

3. Extrato e Filtros:
   - Lista cronológica das transações com ícone, descrição, data/hora, badge da categoria e valor formatado.
   - Abas de filtro rápido: "Todos", "Meu Salário", "Saídas Salário", "Marcenaria".
   - Opção de editar ou excluir um lançamento.
   - Botão para exportar o extrato filtrado em CSV.

### Persistência de Dados
- Estruture a camada de dados isolada em um hook/serviço (useTransactions.js) usando localStorage inicialmente, mas deixe a interface dos métodos (addTransaction, deleteTransaction, getTransactions) assíncrona e pronta para eu substituir pelo client do Supabase na próxima etapa.

Crie toda a estrutura de arquivos, instale as dependências necessárias e inicie o servidor de desenvolvimento para eu testar.
```

</details>
