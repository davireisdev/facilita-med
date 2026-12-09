-- O app aceita até R$ 999.999.999,99 (99.999.999.999 centavos), que não cabe em integer.
-- Para quem já rodou a migration inicial com integer. Pode rodar de novo sem problema.
alter table public.transactions alter column amount_cents type bigint;
