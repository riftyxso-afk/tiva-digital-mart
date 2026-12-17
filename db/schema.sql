create extension if not exists "pgcrypto";

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category_id uuid references categories(id) on delete set null,
  product_type text not null check (product_type in ('digital', 'physical')),
  description text not null,
  benefits text[] not null default '{}',
  image_url text,
  price integer not null check (price >= 0),
  compare_at_price integer,
  cost_price integer,
  stock integer not null default 0,
  weight integer,
  badge text,
  supplier_link text,
  digital_file_link text,
  digital_file_url text,
  digital_delivery_note text,
  delivery_format text not null default 'link',
  delivery_file_name text,
  delivery_file_content text,
  has_warranty boolean not null default false,
  warranty_text text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table products add column if not exists delivery_format text not null default 'link';
alter table products add column if not exists delivery_file_name text;
alter table products add column if not exists delivery_file_content text;
alter table products add column if not exists has_warranty boolean not null default false;
alter table products add column if not exists warranty_text text;

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id text,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  address text not null,
  province text not null,
  city text not null,
  district text not null,
  postal_code text not null,
  note text,
  payment_method text not null,
  shipping_method text not null,
  subtotal integer not null,
  shipping_cost integer not null default 0,
  admin_fee integer not null default 0,
  total integer not null,
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded', 'rejected')),
  order_status text not null default 'pending' check (order_status in ('pending', 'waiting_payment', 'waiting_verification', 'approved', 'payment_rejected', 'processing', 'shipped', 'completed', 'cancelled')),
  tracking_number text,
  duitku_reference text,
  duitku_payment_url text,
  duitku_va_number text,
  duitku_raw_response jsonb,
  paid_at timestamptz,
  payment_proof_url text,
  payment_proof_note text,
  payment_proof_submitted_at timestamptz,
  approved_by text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table orders add column if not exists payment_proof_note text;
alter table orders add column if not exists payment_proof_submitted_at timestamptz;
alter table orders drop constraint if exists orders_order_status_check;
alter table orders add constraint orders_order_status_check check (
  order_status in ('pending', 'waiting_payment', 'waiting_verification', 'approved', 'payment_rejected', 'processing', 'shipped', 'completed', 'cancelled')
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  price integer not null,
  quantity integer not null,
  cost_price integer,
  supplier_link text,
  created_at timestamptz not null default now()
);

create table if not exists product_inventory_items (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  account_email text not null,
  account_password text not null,
  two_factor_secret text,
  extra_note text,
  raw_line text,
  status text not null default 'available' check (status in ('available', 'assigned', 'revoked')),
  order_id uuid references orders(id) on delete set null,
  assigned_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists order_deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  delivery_type text not null default 'account' check (delivery_type in ('account', 'txt_file', 'link')),
  account_email text,
  account_password text,
  two_factor_secret text,
  extra_note text,
  txt_file_name text,
  txt_file_content text,
  delivered_by text,
  delivered_at timestamptz not null default now()
);

create table if not exists redeem_tokens (
  id uuid primary key default gen_random_uuid(),
  token text unique not null,
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  customer_name text,
  customer_phone text,
  customer_email text,
  status text not null default 'active' check (status in ('active', 'used', 'expired', 'cancelled')),
  is_used boolean not null default false,
  used_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists redeem_access_logs (
  id uuid primary key default gen_random_uuid(),
  token_id uuid references redeem_tokens(id) on delete cascade,
  order_id uuid references orders(id) on delete cascade,
  customer_phone text,
  customer_email text,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create table if not exists site_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

create table if not exists promo_popups (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  image_url text,
  cta_label text,
  cta_url text,
  popup_type text not null default 'promo',
  highlight_text text,
  cta_prefix text,
  display_mode text not null default 'card',
  is_active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table promo_popups add column if not exists popup_type text not null default 'promo';
alter table promo_popups add column if not exists highlight_text text;
alter table promo_popups add column if not exists cta_prefix text;
alter table promo_popups add column if not exists display_mode text not null default 'card';

create table if not exists promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text,
  discount_type text not null default 'percent' check (discount_type in ('percent', 'fixed')),
  discount_value integer not null check (discount_value >= 0),
  requires_share_proof boolean not null default false,
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists share_proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete set null,
  customer_phone text,
  customer_email text,
  promo_code text not null,
  proof_image_url text,
  proof_text text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  approved_by text,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists product_view_events (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id) on delete cascade,
  category_id uuid references categories(id) on delete set null,
  session_id text,
  created_at timestamptz not null default now()
);

create table if not exists crm_customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  city text,
  segment text not null default 'leads' check (segment in ('vip', 'repeat', 'leads', 'followup')),
  tags text[] not null default '{}',
  notes text,
  total_orders integer not null default 0,
  total_spent integer not null default 0,
  last_order_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists chat_sessions (
  id uuid primary key default gen_random_uuid(),
  session_token text not null unique,
  user_id text,
  customer_name text not null default 'Pengunjung',
  customer_email text,
  customer_phone text,
  mode text not null default 'ai' check (mode in ('ai', 'human')),
  status text not null default 'open' check (status in ('open', 'waiting_admin', 'active_admin', 'closed')),
  unread_admin_count integer not null default 0,
  unread_customer_count integer not null default 0,
  last_message_preview text,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references chat_sessions(id) on delete cascade,
  sender_role text not null check (sender_role in ('customer', 'ai', 'admin', 'system')),
  sender_name text,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists products_category_idx on products(category_id);
create index if not exists products_active_idx on products(is_active);
create index if not exists orders_status_idx on orders(order_status, payment_status);
create index if not exists orders_created_idx on orders(created_at desc);
create index if not exists order_items_order_idx on order_items(order_id);
create index if not exists product_inventory_product_status_idx on product_inventory_items(product_id, status);
create index if not exists order_deliveries_order_idx on order_deliveries(order_id);
create unique index if not exists redeem_tokens_order_unique on redeem_tokens(order_id);
create index if not exists redeem_tokens_token_idx on redeem_tokens(token);
create index if not exists crm_customers_phone_idx on crm_customers(phone);
create index if not exists crm_customers_segment_idx on crm_customers(segment);
create index if not exists chat_sessions_status_idx on chat_sessions(status, last_message_at desc);
create index if not exists chat_messages_session_idx on chat_messages(session_id, created_at asc);

drop trigger if exists products_updated_at on products;
create trigger products_updated_at before update on products
for each row execute function set_updated_at();

drop trigger if exists orders_updated_at on orders;
create trigger orders_updated_at before update on orders
for each row execute function set_updated_at();

drop trigger if exists redeem_tokens_updated_at on redeem_tokens;
create trigger redeem_tokens_updated_at before update on redeem_tokens
for each row execute function set_updated_at();

drop trigger if exists site_settings_updated_at on site_settings;
create trigger site_settings_updated_at before update on site_settings
for each row execute function set_updated_at();

drop trigger if exists promo_popups_updated_at on promo_popups;
create trigger promo_popups_updated_at before update on promo_popups
for each row execute function set_updated_at();

drop trigger if exists promo_codes_updated_at on promo_codes;
create trigger promo_codes_updated_at before update on promo_codes
for each row execute function set_updated_at();

drop trigger if exists crm_customers_updated_at on crm_customers;
create trigger crm_customers_updated_at before update on crm_customers
for each row execute function set_updated_at();

drop trigger if exists chat_sessions_updated_at on chat_sessions;
create trigger chat_sessions_updated_at before update on chat_sessions
for each row execute function set_updated_at();

-- KQRIS (Karuhun QRIS) dynamic QRIS: one row per generated QRIS attempt for an order.
create table if not exists kqris_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  attempt integer not null,
  token text not null unique,
  kqris_id text,
  requested_amount integer not null,
  unique_code integer not null default 0,
  amount integer not null,
  qris_string text,
  qris_url text,
  payment_link text,
  provider_selector text,
  expires_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired')),
  paid_at timestamptz,
  issuer text,
  provider_transaction_id text,
  created_at timestamptz not null default now(),
  unique (order_id, attempt)
);

create index if not exists kqris_transactions_order_idx on kqris_transactions(order_id, created_at desc);

-- Webhook deliveries keyed by x-karuhun-delivery so retries never fulfill an order twice.
create table if not exists kqris_webhook_deliveries (
  delivery_id text primary key,
  token text,
  order_id uuid references orders(id) on delete set null,
  result text not null default 'received',
  payload jsonb,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

-- Telegram admin bot: per-chat conversation state and processed update ids (retries are ignored).
create table if not exists telegram_bot_state (
  chat_id bigint primary key,
  state text not null default 'idle',
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists telegram_updates (
  update_id bigint primary key,
  received_at timestamptz not null default now()
);
