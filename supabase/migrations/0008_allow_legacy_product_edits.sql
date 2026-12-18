-- Validate every required asset when publishing. Existing listings can be edited
-- and repaired one file at a time, including listings published before file checks.
create or replace function public.validate_product_publish() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  publishing boolean;
  check_cover boolean;
  check_sample boolean;
  check_paid boolean;
begin
  if new.status <> 'published' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    publishing := true;
    check_cover := true;
    check_sample := true;
    check_paid := true;
  else
    publishing := old.status is distinct from 'published';
    check_cover := publishing or new.cover_url is distinct from old.cover_url;
    check_sample := publishing or new.sample_path is distinct from old.sample_path;
    check_paid := publishing or new.paid_file_path is distinct from old.paid_file_path;
  end if;

  if check_cover and nullif(btrim(new.cover_url), '') is null then
    raise exception 'Upload a cover image before publishing or replacing the cover.';
  end if;

  if check_sample and not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'samples' and o.name = new.sample_path
      and lower(o.name) like '%.pdf'
  ) then
    raise exception 'Upload the sample PDF to the private samples bucket.';
  end if;

  if check_paid and not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'ebooks' and o.name = new.paid_file_path
      and lower(o.name) like '%.pdf'
  ) then
    raise exception 'Upload the paid PDF to the private ebooks bucket.';
  end if;

  if publishing and not exists (
    select 1 from public.site_settings
    where key in ('whatsapp_number', 'store.whatsapp')
      and regexp_replace(value #>> '{}', '[^0-9]', '', 'g') ~ '^(0091|91|0)?[6-9][0-9]{9}$'
  ) then
    raise exception 'Configure the store WhatsApp number before publishing.';
  end if;

  return new;
end $$;