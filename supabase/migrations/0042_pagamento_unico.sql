-- O mesmo pagamento da Stripe não pode somar créditos duas vezes.
-- Não altera nenhum registro existente.
create unique index if not exists credit_transactions_pagamento_unico
  on public.credit_transactions (stripe_payment_id)
  where stripe_payment_id is not null;
