-- Optional category artwork used by the responsive admin category manager.
alter table public.categories add column if not exists image_url text;
