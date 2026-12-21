-- Optional secondary memberships inherit the products table's RLS.
alter table public.products
  add column if not exists additional_category_ids uuid[] not null default '{}';
