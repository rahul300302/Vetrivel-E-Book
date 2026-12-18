create extension if not exists pgcrypto;
create type public.product_status as enum ('draft','published','archived');
create type public.order_status as enum ('pending','awaiting_payment','paid','fulfilled','cancelled','expired');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role = 'admin'),
  display_name text,
  created_at timestamptz not null default now()
);
create table public.categories (
  id uuid primary key default gen_random_uuid(), name text not null, slug text unique not null,
  description text, sort_order int not null default 0, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  title text not null, tamil_title text, description text, status public.product_status not null default 'draft',
  price_paise int not null check (price_paise >= 0), compare_at_paise int check (compare_at_paise >= 0),
  language text not null default 'Tamil', pages int check (pages > 0), format text not null default 'PDF',
  category_id uuid references public.categories(id) on delete set null, cover_url text,
  sample_path text, paid_file_path text, featured boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index products_public_idx on public.products(status, created_at desc);
create table public.orders (
  id uuid primary key default gen_random_uuid(), customer_name text not null,
  customer_phone text not null, product_id uuid references public.products(id) on delete set null,
  product_title_snapshot text not null, price_paise_snapshot int not null check (price_paise_snapshot >= 0),
  status public.order_status not null default 'pending', tracking_token_hash text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index orders_created_idx on public.orders(created_at desc);
create table public.site_settings (key text primary key, value jsonb not null default 'null'::jsonb, updated_at timestamptz not null default now());
insert into public.categories(name,slug) values ('Tamil Devotional Books','tamil-devotional-books') on conflict do nothing;
insert into public.products(slug,title,tamil_title,description,price_paise,compare_at_paise,language,pages,category_id,status)
select 'ayyappan-tamil-ebook','Ayyappan Tamil Devotional eBook','சுவாமியே சரணம் ஐயப்பா',
'A 50-page Tamil devotional eBook for Ayyappan devotees. Includes the Ayyappan story, pilgrimage guidance, 41-day observance notes and devotional chants. Upload the real cover and PDF before publishing.',5900,14900,'Tamil',50,id,'draft'
from public.categories where slug='tamil-devotional-books' on conflict(slug) do nothing;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.site_settings enable row level security;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
create policy "public reads active categories" on public.categories for select using (active or public.is_admin());
create policy "public reads published products" on public.products for select using (status='published' or public.is_admin());
create policy "admins manage products" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "admins read profiles" on public.profiles for select using (public.is_admin() or id=auth.uid());
create policy "admins update own profile" on public.profiles for update using (id=auth.uid() and public.is_admin()) with check (id=auth.uid() and public.is_admin());
create policy "admins read orders" on public.orders for select using (public.is_admin());
create policy "admins update orders" on public.orders for update using (public.is_admin()) with check (public.is_admin());
create policy "admins read settings" on public.site_settings for select using (public.is_admin());
create policy "public reads whatsapp setting" on public.site_settings for select using (key='whatsapp_number');
create policy "admins manage settings" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets(id,name,public) values ('covers','covers',true),('samples','samples',false),('ebooks','ebooks',false) on conflict(id) do nothing;
create policy "public reads covers" on storage.objects for select using (bucket_id='covers');
create policy "admins manage book files" on storage.objects for all using (bucket_id in ('covers','samples','ebooks') and public.is_admin()) with check (bucket_id in ('covers','samples','ebooks') and public.is_admin());

-- Admin creation is controlled by the project owner: create an Auth user, then run:
-- insert into public.profiles(id, role, display_name) values ('AUTH-USER-UUID', 'admin', 'Store administrator');
