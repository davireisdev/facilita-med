# Facilita Med · Controle de Pix

Aplicação web responsiva (mobile-first) para controlar transferências Pix, separando três coisas que costumam se misturar:

- o que **entra do salário**;
- o que **sai do salário** (gastos pessoais);
- o que é **gasto do negócio**, no nosso caso a **marcenaria**.

A ideia é que qualquer pessoa consiga usar: a marcenaria é só o exemplo. Quem trabalha com outra coisa troca o nome do negócio e continua com os gastos dele separados do salário.

## Stack

| Parte | Tecnologia |
|---|---|
| Interface | React + Vite |
| Estilo | Tailwind CSS |
| Ícones | Lucide Icons |
| Dados (agora) | `localStorage` |
| Dados (próxima etapa) | Supabase |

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

## Persistência de dados

A camada de dados fica isolada em um hook/serviço, **`useTransactions.js`**, usando `localStorage` por enquanto.

Os métodos já nascem **assíncronos**, para que trocar o `localStorage` pelo client do Supabase mexa só nesse arquivo, sem precisar alterar as telas:

| Método | Faz o quê |
|---|---|
| `getTransactions()` | Lista os lançamentos |
| `addTransaction(dados)` | Cria um lançamento |
| `deleteTransaction(id)` | Exclui um lançamento |

Cada lançamento guarda: tipo, valor, descrição/destinatário, data e hora, e se foi descontado do salário (só para gastos da marcenaria).

## Roadmap

- [ ] Cards de resumo + seletor de mês/ano
- [ ] Modal "+ Novo Pix" com máscara de moeda
- [ ] Extrato com abas, edição e exclusão
- [ ] Exportar extrato filtrado em CSV
- [ ] Trocar `localStorage` pelo Supabase
- [ ] Nome do negócio editável ("Marcenaria" vira o que a pessoa quiser)
- [ ] Relatório inteligente (resumos e alertas automáticos sobre os gastos)

## Pontos para alinharmos

1. **Nome da opção:** o prompt usa duas versões, "Pago com meu salário pessoal" e "Descontar este valor do meu salário pessoal". Vale escolher uma.
2. **Editar lançamento:** a lista de métodos não tem `updateTransaction(id, dados)`, que a edição vai precisar.
3. **Saldo do mês ou acumulado:** os totais filtram pelo mês, mas "Saldo Pessoal **Atual**" pode querer dizer o saldo acumulado até hoje.
4. **Cor da marcenaria:** azul separa melhor do vermelho e do verde para quem é daltônico. Âmbar fica parecido com o laranja da saída.

## Como trabalhar juntos

1. Crie uma branch para cada tarefa: `git checkout -b feat/nome-da-tarefa`.
2. Faça commits pequenos e abra um Pull Request para a `main`.
3. O outro revisa antes de juntar.

Para rodar o projeto (React + Vite):

```bash
npm install
npm run dev
```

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
