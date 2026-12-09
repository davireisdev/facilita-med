-- Facilita Med · estrutura inicial
-- Rode este arquivo inteiro no SQL Editor do Supabase (ou com `supabase db push`).
-- Toda a segurança fica aqui: cada usuário só enxerga e altera os próprios dados (RLS).

-- ─────────────────────────────── Lançamentos ───────────────────────────────
create sequence if not exists public.transactions_sync_seq;

create table if not exists public.transactions (
  id                 uuid primary key,                       -- gerado no aparelho (funciona offline)
  user_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type               text not null check (type in ('salary_in', 'salary_out', 'business_expense')),
  amount_cents       bigint not null check (amount_cents > 0 and amount_cents <= 99999999999),
  description        text not null default '' check (char_length(description) <= 200),
  occurred_at        timestamptz not null,
  deduct_from_salary boolean not null default false,
  created_at         timestamptz not null,
  updated_at         timestamptz not null,                   -- relógio do aparelho: decide conflito
  deleted_at         timestamptz,                            -- exclusão lógica, para chegar aos outros aparelhos
  sync_seq           bigint not null default nextval('public.transactions_sync_seq'), -- cursor da sincronização
  -- "Descontar do salário" só existe para gasto do negócio
  constraint deduct_only_business check (deduct_from_salary = false or type = 'business_expense')
);

create index if not exists transactions_user_seq_idx on public.transactions (user_id, sync_seq);

-- Antes de gravar: dono e criação não mudam, a alteração mais nova vence e o cursor avança.
create or replace function public.transactions_before_write()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.user_id    := old.user_id;
    new.created_at := old.created_at;
    -- Chegou uma versão mais velha do que a gravada (outro aparelho já mandou uma mais nova): ignora.
    if new.updated_at < old.updated_at then
      return old;
    end if;
  end if;
  new.sync_seq := nextval('public.transactions_sync_seq');
  return new;
end;
$$;

drop trigger if exists transactions_before_write on public.transactions;
create trigger transactions_before_write
  before insert or update on public.transactions
  for each row execute function public.transactions_before_write();

alter table public.transactions enable row level security;

drop policy if exists "transactions: ler os meus" on public.transactions;
create policy "transactions: ler os meus" on public.transactions
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "transactions: criar os meus" on public.transactions;
create policy "transactions: criar os meus" on public.transactions
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "transactions: alterar os meus" on public.transactions;
create policy "transactions: alterar os meus" on public.transactions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
-- Sem política de DELETE: ninguém apaga linha de verdade pelo app (exclusão é lógica).

-- ─────────────────────────────── Configurações ───────────────────────────────
create table if not exists public.user_settings (
  user_id       uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  business_name text not null default 'Marcenaria'
                check (char_length(btrim(business_name)) between 1 and 40),
  updated_at    timestamptz not null default now()
);

create or replace function public.user_settings_before_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.user_id := old.user_id;
  new.business_name := btrim(new.business_name);
  if new.updated_at < old.updated_at then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists user_settings_before_update on public.user_settings;
create trigger user_settings_before_update
  before update on public.user_settings
  for each row execute function public.user_settings_before_update();

alter table public.user_settings enable row level security;

drop policy if exists "user_settings: ler a minha" on public.user_settings;
create policy "user_settings: ler a minha" on public.user_settings
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "user_settings: criar a minha" on public.user_settings;
create policy "user_settings: criar a minha" on public.user_settings
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "user_settings: alterar a minha" on public.user_settings;
create policy "user_settings: alterar a minha" on public.user_settings
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Só usuários logados acessam; visitante anônimo não vê nada.
revoke all on public.transactions, public.user_settings from anon;
grant select, insert, update on public.transactions, public.user_settings to authenticated;
grant usage on sequence public.transactions_sync_seq to authenticated;
