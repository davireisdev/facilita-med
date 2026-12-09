# Como ligar o Supabase

O app não tem backend próprio: o navegador fala direto com o Supabase. Toda a segurança e as regras ficam no banco, em [`supabase/migrations/20261209000000_inicial.sql`](../supabase/migrations/20261209000000_inicial.sql):

| Regra | Onde fica |
|---|---|
| Cada usuário só vê e altera os próprios lançamentos | RLS (políticas por `auth.uid()`) |
| Tipo válido, valor maior que zero, "descontar do salário" só em gasto do negócio | `check` (constraints) |
| Ninguém apaga linha de verdade; exclusão é lógica (`deleted_at`) | Sem política de `DELETE` |
| A alteração mais nova vence; dono e data de criação não mudam | Trigger `transactions_before_write` |
| Cursor da sincronização (`sync_seq`) avança a cada gravação | Trigger + sequence |
| Nome do negócio entre 1 e 40 letras | `check` em `user_settings` |
| Visitante sem login não acessa nada | `revoke` do papel `anon` |

## 1. Conta

O plano grátis permite **2 projetos ativos por pessoa**, somando todas as organizações. Se a sua conta já tem 2, há dois caminhos:

- criar uma conta nova só para este projeto; ou
- o dreeeik cria o projeto na conta dele e convida você em **Organization → Team → Invite**.

## 2. Criar o projeto

1. **New project**, nome `facilita-med`.
2. Região **South America (São Paulo)**.
3. Guarde a senha do banco num lugar seguro. O app não usa essa senha.

## 3. Criar as tabelas e a segurança

1. Abra **SQL Editor → New query**.
2. Cole o arquivo inteiro `supabase/migrations/20261209000000_inicial.sql` e clique em **Run**. Se o projeto foi criado antes de 09/12/2026, rode também `20261209010000_valor_bigint.sql`.
3. Confira em **Table Editor** que existem `transactions` e `user_settings`, as duas com **RLS enabled**.

O arquivo pode ser rodado de novo sem quebrar nada.

## 4. Login pelo e-mail

O app entra sem senha: o Supabase manda um e-mail e a pessoa **toca no link** ou **digita o código**.

1. **Authentication → Sign In / Providers → Email**: deixe ligado.
2. **Authentication → URL Configuration → Redirect URLs**: adicione `http://localhost:*/**` (para testar no PC) e, quando publicar, o endereço do site com `/**` no fim. O link do e-mail só volta para endereços dessa lista.
3. **Com o e-mail padrão do Supabase (plano grátis):**
   - o e-mail vem **só com o link**, porque desde junho de 2026 projetos grátis novos não podem editar os templates sem SMTP próprio;
   - só chega para **membros da equipe do projeto**;
   - o link precisa ser aberto **no mesmo aparelho e navegador** do app. No iPhone, com o app instalado, o link abre no Safari e não no app.
4. **Com SMTP próprio** (Brevo ou Resend têm plano grátis), em **Authentication → Emails → SMTP Settings**:
   - qualquer pessoa recebe o e-mail;
   - dá para editar os templates **Magic Link** e **Confirm signup** e incluir o código, que funciona dentro do app instalado:

     ```html
     <h2>Seu código do Facilita Med</h2>
     <p>Digite este código no app: <strong>{{ .Token }}</strong></p>
     ```

## 5. Variáveis de ambiente

1. Em **Project Settings → API Keys**, copie a **URL do projeto** e a **Publishable key** (`sb_publishable_…`; em projetos antigos, a `anon` key também serve).
2. Na pasta do projeto, copie `.env.example` para `.env.local` e preencha:

   ```bash
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxx
   ```

3. **Nunca** coloque a `secret` / `service_role` key no front-end: ela passa por cima do RLS.

O `.env.local` não vai para o Git. Sem ele, o app funciona normalmente, só que com os dados apenas no aparelho.

## 6. Testar

1. `npm install` e `npm run dev`.
2. No app, toque na engrenagem ⚙ → **Conta e sincronização** → seu e-mail → **Receber código** → toque no link do e-mail (ou digite o código, se tiver SMTP próprio).
3. Lance um Pix e confira a linha em **Table Editor → transactions**.
4. Teste offline: DevTools → **Network → Offline**, lance um Pix (aparece "1 pendente"), volte para **Online** e veja ele subir sozinho.

## 7. Publicar (quando for para o celular)

O PWA só instala em **HTTPS**. Na Vercel ou na Netlify, cadastre as mesmas duas variáveis do passo 5 nas configurações do projeto e faça o deploy. Depois, em **Authentication → URL Configuration**, coloque o endereço publicado em **Site URL**.

## Como a sincronização usa o banco

- **Envio:** os registros da fila local (outbox) vão com `upsert` por `id`. Reenviar não duplica.
- **Recebimento:** o app pede as linhas com `sync_seq` maior que o último cursor salvo, em páginas de 500.
- **Conflito:** se chega uma versão mais velha (`updated_at` menor), o trigger mantém a que já estava.
- **Sair da conta** apaga os dados do aparelho (eles continuam no Supabase), para o próximo usuário do celular não ver nada.
