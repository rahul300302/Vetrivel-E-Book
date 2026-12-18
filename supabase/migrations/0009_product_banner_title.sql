alter table public.products
  add column if not exists banner_title text
    check (banner_title is null or char_length(banner_title) <= 60);

alter table public.products
  alter column desktop_banner_position set default 'center top',
  alter column mobile_banner_position set default 'center top';

update public.products
set banner_title = 'Ayyappan'
where slug = 'ayyappan-tamil-ebook' and banner_title is null;

notify pgrst, 'reload schema';