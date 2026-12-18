-- Ensure production databases have the category image column and refresh PostgREST.
alter table public.categories add column if not exists image_url text;
notify pgrst, 'reload schema';