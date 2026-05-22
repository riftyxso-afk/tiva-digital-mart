create table if not exists public.site_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

create table if not exists public.promo_popups (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  image_url text,
  cta_label text,
  cta_url text,
  is_active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.promo_codes (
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

create table if not exists public.share_proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  customer_phone text,
  customer_email text,
  promo_code text not null,
  proof_image_url text,
  proof_text text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.product_view_events (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  session_id text,
  created_at timestamptz not null default now()
);

insert into public.promo_codes (code, description, discount_type, discount_value, requires_share_proof, is_active)
values ('SHARETIVA50', 'Share Tiva Digital Mart ke social media untuk diskon 50%.', 'percent', 50, true, true)
on conflict (code) do update set description = excluded.description, discount_type = excluded.discount_type, discount_value = excluded.discount_value, requires_share_proof = excluded.requires_share_proof;

insert into storage.buckets (id, name, public)
values ('share-proofs', 'share-proofs', true)
on conflict (id) do nothing;

alter table public.site_settings enable row level security;
alter table public.promo_popups enable row level security;
alter table public.promo_codes enable row level security;
alter table public.share_proofs enable row level security;
alter table public.product_view_events enable row level security;

drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings" on public.site_settings for select using (true);
drop policy if exists "Admin can manage site settings" on public.site_settings;
create policy "Admin can manage site settings" on public.site_settings for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Public can read active promo popups" on public.promo_popups;
create policy "Public can read active promo popups" on public.promo_popups for select using (is_active = true);
drop policy if exists "Admin can manage promo popups" on public.promo_popups;
create policy "Admin can manage promo popups" on public.promo_popups for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Public can read active promo codes" on public.promo_codes;
create policy "Public can read active promo codes" on public.promo_codes for select using (is_active = true);
drop policy if exists "Admin can manage promo codes" on public.promo_codes;
create policy "Admin can manage promo codes" on public.promo_codes for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Admin can read share proofs" on public.share_proofs;
create policy "Admin can read share proofs" on public.share_proofs for select using (auth.role() = 'authenticated');
drop policy if exists "Public can create share proofs" on public.share_proofs;
create policy "Public can create share proofs" on public.share_proofs for insert with check (true);
drop policy if exists "Admin can update share proofs" on public.share_proofs;
create policy "Admin can update share proofs" on public.share_proofs for update using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Public can create product views" on public.product_view_events;
create policy "Public can create product views" on public.product_view_events for insert with check (true);
drop policy if exists "Admin can read product views" on public.product_view_events;
create policy "Admin can read product views" on public.product_view_events for select using (auth.role() = 'authenticated');

drop policy if exists "Public can upload share proofs" on storage.objects;
create policy "Public can upload share proofs" on storage.objects for insert with check (bucket_id = 'share-proofs');
drop policy if exists "Public can read share proofs" on storage.objects;
create policy "Public can read share proofs" on storage.objects for select using (bucket_id = 'share-proofs');
