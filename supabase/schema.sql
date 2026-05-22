create extension if not exists "pgcrypto";

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamp with time zone default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category_id uuid references categories(id) on delete set null,
  product_type text not null check (product_type in ('digital', 'physical')),
  description text not null,
  benefits text[] default '{}',
  image_url text,
  price integer not null check (price >= 0),
  compare_at_price integer,
  cost_price integer,
  stock integer default 0,
  weight integer,
  badge text,
  supplier_link text,
  digital_file_link text,
  digital_delivery_note text,
  is_active boolean default true,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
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
  shipping_cost integer default 0,
  admin_fee integer default 0,
  total integer not null,
  payment_status text default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  order_status text default 'pending' check (order_status in ('pending', 'processing', 'shipped', 'completed', 'cancelled')),
  tracking_number text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  price integer not null,
  quantity integer not null,
  cost_price integer,
  supplier_link text,
  created_at timestamp with time zone default now()
);

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists products_updated_at on products;
create trigger products_updated_at before update on products
for each row execute function set_updated_at();

drop trigger if exists orders_updated_at on orders;
create trigger orders_updated_at before update on orders
for each row execute function set_updated_at();

alter table categories enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

create policy "Public can read active categories" on categories for select using (true);
create policy "Public can read active products" on products for select using (is_active = true or auth.role() = 'authenticated');
create policy "Authenticated admins manage categories" on categories for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage products" on products for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Public create orders" on orders for insert with check (true);
create policy "Public read orders by id" on orders for select using (true);
create policy "Authenticated admins update orders" on orders for update using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Public create order items" on order_items for insert with check (true);
create policy "Public read order items" on order_items for select using (true);
create policy "Authenticated admins update order items" on order_items for update using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public read product images" on storage.objects for select using (bucket_id = 'product-images');
create policy "Authenticated upload product images" on storage.objects for insert with check (bucket_id = 'product-images' and auth.role() = 'authenticated');
create policy "Authenticated update product images" on storage.objects for update using (bucket_id = 'product-images' and auth.role() = 'authenticated');
create policy "Authenticated delete product images" on storage.objects for delete using (bucket_id = 'product-images' and auth.role() = 'authenticated');
