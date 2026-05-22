alter table orders add column if not exists duitku_reference text;
alter table orders add column if not exists duitku_payment_url text;
alter table orders add column if not exists duitku_va_number text;
alter table orders add column if not exists duitku_raw_response jsonb;
alter table orders add column if not exists paid_at timestamp with time zone;
