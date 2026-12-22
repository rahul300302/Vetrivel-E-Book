-- No changes to existing products, readers or orders. Only server routes write.
create table if not exists public.store_visits (
  id uuid primary key,
  visitor uuid not null,
  session_id uuid not null,
  kind text not null check (kind in ('page','sample','whatsapp')),
  book text,
  device text not null,
  browser text not null,
  source text not null,
  country text,
  city text,
  seconds integer not null default 0 check(seconds between 0 and 86400),
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index if not exists store_visits_created on public.store_visits(created_at);
create index if not exists store_visits_seen on public.store_visits(last_seen);
create table if not exists public.sample_contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null check(char_length(name) between 1 and 80),
  email text not null check(char_length(email) <= 254),
  book text not null,
  language text not null,
  consent_version text not null default 'book-reply-v1',
  created_at timestamptz not null default now()
);
create index if not exists sample_contacts_created on public.sample_contacts(created_at);
create unique index if not exists sample_contact_day on public.sample_contacts
  (lower(email), book, language, ((created_at at time zone 'Asia/Kolkata')::date));

alter table public.store_visits enable row level security;
alter table public.sample_contacts enable row level security;
revoke all on public.store_visits, public.sample_contacts from public, anon, authenticated;
grant select on public.store_visits to authenticated;
grant select, delete on public.sample_contacts to authenticated;
grant select, insert, update, delete on public.store_visits, public.sample_contacts to service_role;
drop policy if exists visits_admin_read on public.store_visits;
create policy visits_admin_read on public.store_visits for select to authenticated using (public.is_admin());
drop policy if exists contacts_admin_read on public.sample_contacts;
create policy contacts_admin_read on public.sample_contacts for select to authenticated using (public.is_admin());
drop policy if exists contacts_admin_delete on public.sample_contacts;
create policy contacts_admin_delete on public.sample_contacts for delete to authenticated using (public.is_admin());

-- Expire this feature's data on the next write, even if only contacts are used.
create or replace function public.expire_store_visits() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.store_visits where created_at < now() - interval '90 days';
  delete from public.sample_contacts where created_at < now() - interval '90 days';
  return null;
end $$;
revoke all on function public.expire_store_visits() from public, anon, authenticated;
drop trigger if exists expire_visits on public.store_visits;
create trigger expire_visits after insert on public.store_visits
for each statement execute function public.expire_store_visits();
drop trigger if exists expire_contacts on public.sample_contacts;
create trigger expire_contacts after insert on public.sample_contacts
for each statement execute function public.expire_store_visits();

create or replace function public.store_traffic() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  midnight timestamptz := date_trunc('day',now(),'Asia/Kolkata');
begin
  if public.is_admin() is not true then
    raise exception 'Administrator access required' using errcode='42501';
  end if;
  return (
    with recent as (
      select * from public.store_visits where created_at >= midnight - interval '29 days'
    ), pages as (
      select * from recent where kind='page'
    ), breakdown as (
      select dim.label, dim.value, count(distinct session_id) as visits
      from pages cross join lateral (values
        ('Sources',source),('Devices',device),('Browsers',browser),
        ('Countries',coalesce(country,'Unknown')),
        ('Cities',coalesce(city,'Unknown'))
      ) dim(label,value)
      group by dim.label, dim.value
    ), ranked as (
      select *,row_number() over(partition by label order by visits desc,value) as rank from breakdown
    )
    select jsonb_build_object(
      'visits',count(distinct session_id) filter(where kind='page'),
      'visitors',count(distinct visitor) filter(where kind='page'),
      'today',count(distinct session_id) filter(where kind='page' and created_at>=midnight),
      'week',count(distinct session_id) filter(where kind='page' and created_at>=midnight-interval '6 days'),
      'month',count(distinct session_id) filter(where kind='page' and created_at>=midnight-interval '29 days'),
      'active',count(distinct visitor) filter(where last_seen>=now()-interval '5 minutes'),
      'views',count(*) filter(where kind='page' and created_at>=midnight-interval '29 days'),
      'samples',count(*) filter(where kind='sample' and created_at>=midnight-interval '29 days'),
      'clicks',count(*) filter(where kind='whatsapp' and created_at>=midnight-interval '29 days'),
      'average',coalesce(round((select avg(seconds) from pages)),0),
      'books',(select coalesce(jsonb_agg(b),'[]'::jsonb) from (
        select book,count(*) filter(where kind='page') as views,
          count(*) filter(where kind='sample') as samples,
          count(*) filter(where kind='whatsapp') as clicks
        from recent where book is not null group by book order by views desc,samples desc,book limit 12
      ) b),
      'breakdown',(select coalesce(jsonb_agg(r order by label,rank),'[]'::jsonb) from ranked r where rank<=5)
    ) from public.store_visits where created_at>=now()-interval '90 days'
  );
end $$;
revoke all on function public.store_traffic() from public, anon;
grant execute on function public.store_traffic() to authenticated;
notify pgrst, 'reload schema';
