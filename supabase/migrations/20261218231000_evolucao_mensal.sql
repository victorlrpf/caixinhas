-- Gráfico de evolução: quanto entrou e saiu de cada caixinha em cada mês.
-- O app soma mês a mês para desenhar a linha do total e calcular a previsão da meta.
-- security_invoker: cada um só vê os meses das caixinhas de que participa (RLS dos depósitos e retiradas).

create or replace view public.group_monthly_totals
with (security_invoker = true) as
select
  t.group_id,
  t.month,
  sum(t.deposited_cents)::bigint as deposited_cents,
  sum(t.withdrawn_cents)::bigint as withdrawn_cents
from (
  select group_id,
         date_trunc('month', deposited_on)::date as month,
         amount_cents as deposited_cents,
         0::bigint as withdrawn_cents
  from public.deposits
  union all
  select group_id,
         date_trunc('month', withdrawn_on)::date as month,
         0::bigint,
         amount_cents
  from public.withdrawals
) t
group by t.group_id, t.month;

grant select on public.group_monthly_totals to authenticated;
revoke all on public.group_monthly_totals from anon;
