-- sample_path stays the preview for the paid edition's language.
-- Existing paired records retain their independent sample_path values.
alter table public.products
  add column if not exists alternate_sample_path text;

create or replace function public.validate_alternate_sample() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.alternate_sample_path is not null and not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'samples' and o.name = new.alternate_sample_path
      and lower(o.name) like '%.pdf'
  ) then
    raise exception 'Upload the alternate sample PDF to the private samples bucket.';
  end if;
  return new;
end $$;

drop trigger if exists products_validate_alternate_sample on public.products;
create trigger products_validate_alternate_sample
before insert or update of alternate_sample_path on public.products
for each row execute function public.validate_alternate_sample();
