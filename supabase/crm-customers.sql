create table if not exists crm_customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  city text,
  segment text not null default 'leads' check (segment in ('vip', 'repeat', 'leads', 'followup')),
  tags text[] default '{}',
  notes text,
  total_orders integer default 0,
  total_spent integer default 0,
  last_order_at timestamp with time zone,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create index if not exists crm_customers_phone_idx on crm_customers(phone);
create index if not exists crm_customers_segment_idx on crm_customers(segment);

drop trigger if exists crm_customers_updated_at on crm_customers;
create trigger crm_customers_updated_at before update on crm_customers
for each row execute function set_updated_at();

alter table crm_customers enable row level security;

create policy "Authenticated admins manage crm customers" on crm_customers
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
