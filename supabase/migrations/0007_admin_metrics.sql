-- Aggregate admin reporting in Postgres instead of transferring every order row to the browser.
create or replace view public.admin_order_metrics with (security_invoker = true) as
select
  count(*)::bigint as total_orders,
  count(*) filter (where status in ('paid', 'fulfilled'))::bigint as paid_orders,
  count(*) filter (where status in ('pending', 'awaiting_payment'))::bigint as pending_orders,
  coalesce(sum(price_paise_snapshot) filter (where status in ('paid', 'fulfilled')), 0)::bigint as paid_revenue_paise
from public.orders;

create or replace view public.admin_order_status_counts with (security_invoker = true) as
select status::text as status, count(*)::bigint as count
from public.orders
group by status;

create or replace view public.admin_daily_revenue with (security_invoker = true) as
with store_today as (
  select (now() at time zone 'Asia/Kolkata')::date as day
), days as (
  select store_today.day - offset_days as day
  from store_today cross join generate_series(0, 6) as offsets(offset_days)
), sales as (
  select (created_at at time zone 'Asia/Kolkata')::date as day,
    count(*)::bigint as orders,
    coalesce(sum(price_paise_snapshot), 0)::bigint as revenue_paise
  from public.orders
  cross join store_today
  where status in ('paid', 'fulfilled')
    and created_at >= ((store_today.day - 6)::timestamp at time zone 'Asia/Kolkata')
    and created_at < ((store_today.day + 1)::timestamp at time zone 'Asia/Kolkata')
  group by (created_at at time zone 'Asia/Kolkata')::date
)
select days.day, coalesce(sales.orders, 0)::bigint as orders,
  coalesce(sales.revenue_paise, 0)::bigint as revenue_paise
from days left join sales using (day);

create or replace view public.admin_top_products with (security_invoker = true) as
select product_title_snapshot, count(*)::bigint as order_count,
  coalesce(sum(price_paise_snapshot), 0)::bigint as revenue_paise
from public.orders
where status in ('paid', 'fulfilled')
group by product_title_snapshot
order by order_count desc, product_title_snapshot
limit 5;

grant select on public.admin_order_metrics, public.admin_order_status_counts,
  public.admin_daily_revenue, public.admin_top_products to authenticated;

-- Make payment verification and the corresponding order transition atomic.
create or replace function public.verify_upi_payment(payment_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  target_order uuid;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  update public.payments
  set status = 'verified', verified_at = coalesce(verified_at, now()), verified_by = auth.uid()
  where id = payment_id and method = 'upi'
  returning order_id into target_order;
  if not found then
    raise exception 'UPI payment not found';
  end if;

  update public.orders set status = 'paid', updated_at = now()
  where id = target_order and status in ('pending', 'awaiting_payment');
  if not exists (
    select 1 from public.orders where id = target_order and status in ('paid', 'fulfilled')
  ) then
    raise exception 'This order cannot be marked paid';
  end if;
end $$;
revoke all on function public.verify_upi_payment(uuid) from public, anon;
grant execute on function public.verify_upi_payment(uuid) to authenticated;

notify pgrst, 'reload schema';