-- Add optional storefront artwork and bilingual category labels without altering existing records.
create extension if not exists pgcrypto;

alter table public.categories
  add column if not exists name_ta text,
  add column if not exists name_en text,
  add column if not exists display_order integer;

update public.categories set display_order = sort_order where display_order is null;

alter table public.products
  add column if not exists desktop_banner_url text,
  add column if not exists mobile_banner_url text,
  add column if not exists desktop_banner_position text not null default 'center',
  add column if not exists mobile_banner_position text not null default 'center',
  add column if not exists gallery_urls text[] not null default '{}',
  add column if not exists published_at timestamptz;

alter table public.products alter column gallery_urls set default '{}';

update public.products
set published_at = coalesce(published_at, updated_at, created_at)
where status = 'published';

create or replace function public.set_product_published_at() returns trigger
language plpgsql as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at = now();
  elsif new.status <> 'published' then
    new.published_at = null;
  end if;
  return new;
end $$;

drop trigger if exists products_set_published_at on public.products;
create trigger products_set_published_at
before insert or update of status on public.products
for each row execute function public.set_product_published_at();

drop policy if exists "public reads published reviews for visible books" on public.reviews;
create or replace view public.public_product_ratings as
  select r.product_id, r.rating
  from public.reviews r
  join public.products p on p.id = r.product_id
  where r.status = 'published' and p.status = 'published';
grant select on public.public_product_ratings to anon, authenticated;

create index if not exists products_latest_published_idx
  on public.products(published_at desc)
  where status = 'published';

drop policy if exists "public reads current offers" on public.offers;
create policy "public reads current offers" on public.offers for select
  using (active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));

notify pgrst, 'reload schema';
