-- Production reliability fixes: validate deliverable uploads, expose approved feedback,
-- normalize development seed copy, and add indexes used by measured catalogue/admin queries.

-- Remove setup-only instructions from already seeded/customer-facing descriptions.
update public.products
set description = trim(regexp_replace(description, '\s*Upload the real cover and PDF before publishing\.?', '', 'gi'))
where description ilike '%Upload the real cover and PDF before publishing.%';

-- Make sure publication has a private paid file that actually exists in the delivery bucket.
create or replace function public.validate_product_publish() returns trigger
language plpgsql security definer set search_path=public,storage as $$
begin
  if new.status = 'published' then
    if coalesce(new.cover_url, '') = '' or coalesce(new.sample_path, '') = '' or coalesce(new.paid_file_path, '') = '' then
      raise exception 'A cover, sample PDF, and paid PDF are required before publishing.';
    end if;
    if not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'ebooks' and o.name = new.paid_file_path
        and lower(o.name) like '%.pdf'
    ) then
      raise exception 'Upload the paid PDF to the private ebooks bucket before publishing.';
    end if;
    if not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'samples' and o.name = new.sample_path
        and lower(o.name) like '%.pdf'
    ) then
      raise exception 'Upload the sample PDF to the private samples bucket before publishing.';
    end if;
    if not exists (
      select 1 from public.site_settings
      where key in ('whatsapp_number', 'store.whatsapp')
        and regexp_replace(value #>> '{}', '[^0-9]', '', 'g') ~ '^(0091|91|0)?[6-9][0-9]{9}$'
    ) then
      raise exception 'Configure the store WhatsApp number before publishing.';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists products_require_publish_setup on public.products;
create trigger products_require_publish_setup
before insert or update of status, cover_url, sample_path, paid_file_path
on public.products for each row execute function public.validate_product_publish();

-- Fixed projections expose only approved content attached to published books.
drop policy if exists "public reads published reviews for visible books" on public.reviews;
drop policy if exists "public reads published comments for visible books" on public.comments;

create or replace view public.public_product_reviews with (security_barrier = true) as
select r.id, r.product_id, r.customer_name, r.rating, r.title, r.body, r.verified_purchase, r.created_at
from public.reviews r join public.products p on p.id = r.product_id
where r.status = 'published' and p.status = 'published';

create or replace view public.public_product_comments with (security_barrier = true) as
select c.id, c.product_id, c.customer_name, c.body, c.admin_reply, c.created_at
from public.comments c join public.products p on p.id = c.product_id
where c.status = 'published' and p.status = 'published';

grant select on public.public_product_reviews, public.public_product_comments to anon, authenticated;

-- Inspect delivery associations using metadata only. Run this as an administrator.
create or replace view public.admin_product_delivery_audit with (security_barrier = true, security_invoker = true) as
select p.id, p.slug, p.title,
  exists (select 1 from storage.objects o where o.bucket_id = 'ebooks' and o.name = p.paid_file_path and lower(o.name) like '%.pdf') as paid_pdf_exists,
  exists (select 1 from storage.objects o where o.bucket_id = 'samples' and o.name = p.sample_path and lower(o.name) like '%.pdf') as sample_pdf_exists
from public.products p
where public.is_admin() and p.status = 'published';
revoke all on public.admin_product_delivery_audit from public, anon;
grant select on public.admin_product_delivery_audit to authenticated;

-- Indexes match public catalogue filtering and admin operational lookups.
create index if not exists products_category_published_idx
  on public.products(category_id, created_at desc) where status = 'published';
create index if not exists orders_status_created_idx on public.orders(status, created_at desc);
create index if not exists orders_customer_phone_created_idx on public.orders(customer_phone, created_at desc);
create index if not exists payments_status_created_idx on public.payments(status, created_at desc);
create index if not exists reviews_product_status_created_idx on public.reviews(product_id, status, created_at desc);
create index if not exists comments_product_status_created_idx on public.comments(product_id, status, created_at desc);

notify pgrst, 'reload schema';
