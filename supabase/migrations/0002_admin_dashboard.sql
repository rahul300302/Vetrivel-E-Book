-- Admin operations tables. Existing rows and the initial draft product are preserved.
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
  method text not null default 'upi', amount_paise integer not null check(amount_paise>=0), reference text,
  proof_path text, status text not null default 'pending' check(status in ('pending','verified','rejected')),
  verified_by uuid references public.profiles(id) on delete set null, verified_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists payments_order_idx on public.payments(order_id,created_at desc);
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  customer_name text not null, rating integer not null check(rating between 1 and 5), title text, body text not null,
  verified_purchase boolean not null default false, status text not null default 'pending' check(status in ('pending','published','hidden')),
  created_at timestamptz not null default now()
);
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  customer_name text not null, body text not null, status text not null default 'pending' check(status in ('pending','published','hidden')),
  admin_reply text, replied_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(), name text not null, product_id uuid references public.products(id) on delete cascade,
  discount_percent integer check(discount_percent between 1 and 100), starts_at timestamptz, ends_at timestamptz,
  quantity integer check(quantity is null or quantity>=0), active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(), code text not null unique, discount_percent integer not null check(discount_percent between 1 and 100),
  active boolean not null default true, max_uses integer check(max_uses is null or max_uses>=0), used_count integer not null default 0 check(used_count>=0),
  expires_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(), title text not null, subtitle text, image_url text, href text,
  active boolean not null default false, sort_order integer not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.activity_logs (
  id bigint generated always as identity primary key, actor_id uuid references auth.users(id) on delete set null,
  action text not null, entity text not null, entity_id text, details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_logs_date_idx on public.activity_logs(created_at desc);
alter table public.orders add column if not exists download_count integer not null default 0 check(download_count between 0 and 3);
create or replace view public.admin_customers with (security_invoker=true) as
  select customer_phone as phone, max(customer_name) as name, count(*)::integer as order_count,
  coalesce(sum(price_paise_snapshot) filter(where status in ('paid','fulfilled')),0)::bigint as paid_total_paise,
  max(created_at) as last_order_at from public.orders group by customer_phone;

alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.comments enable row level security;
alter table public.offers enable row level security;
alter table public.coupons enable row level security;
alter table public.banners enable row level security;
alter table public.activity_logs enable row level security;
create policy "admins manage payments" on public.payments for all using(public.is_admin()) with check(public.is_admin());
create policy "admins manage reviews" on public.reviews for all using(public.is_admin()) with check(public.is_admin());
create policy "admins manage comments" on public.comments for all using(public.is_admin()) with check(public.is_admin());
create policy "admins manage offers" on public.offers for all using(public.is_admin()) with check(public.is_admin());
create policy "admins manage coupons" on public.coupons for all using(public.is_admin()) with check(public.is_admin());
create policy "admins manage banners" on public.banners for all using(public.is_admin()) with check(public.is_admin());
create policy "admins read activity" on public.activity_logs for select using(public.is_admin());
create policy "admins write activity" on public.activity_logs for insert with check(public.is_admin());
grant select on public.admin_customers to authenticated;

-- Private uploads remain private. Covers are intentionally public display assets.
insert into storage.buckets(id,name,public) values('site-assets','site-assets',true) on conflict(id) do nothing;
drop policy if exists "admins manage book files" on storage.objects;
create policy "admins manage store assets" on storage.objects for all
  using(bucket_id in ('covers','samples','ebooks','site-assets') and public.is_admin())
  with check(bucket_id in ('covers','samples','ebooks','site-assets') and public.is_admin());
create policy "public reads site assets" on storage.objects for select using(bucket_id='site-assets');
create policy "public reads store display settings" on public.site_settings for select
  using(key like 'store.%' or key in ('announcement_text','announcement_link','announcement_enabled'));

create or replace function public.validate_product_publish() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if new.status='published' then
    if coalesce(new.cover_url,'')='' or coalesce(new.sample_path,'')='' or coalesce(new.paid_file_path,'')='' then
      raise exception 'A cover, sample PDF, and paid PDF are required before publishing.';
    end if;
    if not exists(select 1 from public.site_settings where key='whatsapp_number' and nullif(trim(value #>> '{}'),'') is not null) then
      raise exception 'Configure the store WhatsApp number before publishing.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists products_require_publish_setup on public.products;
create trigger products_require_publish_setup before insert or update of status,cover_url,sample_path,paid_file_path
on public.products for each row execute function public.validate_product_publish();

create or replace function public.claim_order_download(p_order_id uuid,p_token_hash text) returns boolean
language plpgsql security definer set search_path=public as $$
declare changed integer;
begin
  update public.orders set download_count=download_count+1,updated_at=now()
  where id=p_order_id and tracking_token_hash=p_token_hash and status in ('paid','fulfilled') and download_count<3;
  get diagnostics changed=row_count;
  return changed=1;
end $$;
revoke all on function public.claim_order_download(uuid,text) from public,anon,authenticated;
grant execute on function public.claim_order_download(uuid,text) to service_role;
