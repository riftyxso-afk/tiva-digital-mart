alter table orders add column if not exists payment_proof_url text;
alter table orders add column if not exists approved_by uuid;
alter table orders add column if not exists approved_at timestamp with time zone;

alter table products add column if not exists digital_file_url text;

alter table orders drop constraint if exists orders_payment_status_check;
alter table orders add constraint orders_payment_status_check check (payment_status in ('pending', 'paid', 'failed', 'refunded', 'rejected'));

alter table orders drop constraint if exists orders_order_status_check;
alter table orders add constraint orders_order_status_check check (order_status in ('pending', 'waiting_payment', 'approved', 'payment_rejected', 'processing', 'shipped', 'completed', 'cancelled'));

create table if not exists redeem_tokens (
  id uuid primary key default gen_random_uuid(),
  token text unique not null,
  order_id uuid references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  customer_name text,
  customer_phone text,
  customer_email text,
  status text default 'active' check (status in ('active', 'used', 'expired', 'cancelled')),
  is_used boolean default false,
  used_at timestamp with time zone,
  expires_at timestamp with time zone,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists redeem_access_logs (
  id uuid primary key default gen_random_uuid(),
  token_id uuid references redeem_tokens(id) on delete cascade,
  order_id uuid references orders(id) on delete cascade,
  customer_phone text,
  customer_email text,
  ip_address text,
  user_agent text,
  created_at timestamp with time zone default now()
);

create unique index if not exists redeem_tokens_order_unique on redeem_tokens(order_id);
create index if not exists redeem_tokens_token_idx on redeem_tokens(token);

alter table redeem_tokens enable row level security;
alter table redeem_access_logs enable row level security;

create policy "Public can read token by server" on redeem_tokens for select using (true);
create policy "Authenticated admins manage redeem tokens" on redeem_tokens for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Public create redeem logs" on redeem_access_logs for insert with check (true);
create policy "Authenticated admins read redeem logs" on redeem_access_logs for select using (auth.role() = 'authenticated');
