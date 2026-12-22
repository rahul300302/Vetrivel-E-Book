import VisitorReport from './visitor-report';
import { groups } from '@/lib/books';
import type { SupabaseClient } from '@supabase/supabase-js';
import { formatInrPaise } from '@/lib/format';

export default async function Analytics({ supabase }: { supabase: SupabaseClient }) {
  const [metrics, daily, published] = await Promise.all([
    supabase.from('admin_order_metrics').select('total_orders,paid_orders,pending_orders,paid_revenue_paise').single(),
    supabase.from('admin_daily_revenue').select('day,orders,revenue_paise').order('day'),
    supabase.from('products').select('slug,language,category_id').eq('status', 'published'),
  ]);
  const summary = metrics.data;
  const days = daily.data ?? [];
  const maximum = Math.max(...days.map(day => Number(day.revenue_paise)), 1);
  return <main className="admin-content">
    <div className="admin-page-heading"><div><span className="section-kicker">YOUR STORE</span><h1>Analytics</h1></div></div>
    <VisitorReport db={supabase}/>
    <h2>Orders and revenue</h2>
    <div className="metric-grid">
      <Metric label="Orders" value={summary?.total_orders}/>
      <Metric label="Paid revenue" value={summary && formatInrPaise(Number(summary.paid_revenue_paise))}/>
      <Metric label="Awaiting action" value={summary?.pending_orders}/>
      <Metric label="Published books" value={groups(published.data??[]).length}/>
    </div>
    <section className="admin-panel">
      <div className="panel-heading"><div><span className="section-kicker">LAST 7 DAYS</span><h2>Paid revenue</h2></div>{summary && <small>{summary.paid_orders} confirmed {Number(summary.paid_orders) === 1 ? 'order' : 'orders'}</small>}</div>
      {daily.error ? <p className="empty-inline">Revenue history is unavailable.</p> : <div className="revenue-chart">
        {days.map(day => {
          const amount = Number(day.revenue_paise);
          return <div key={day.day}>
            <b>{formatInrPaise(amount)}</b>
            <span className="chart-track"><i style={{ height: `${amount / maximum * 100}%` }}/></span>
            <small>{new Date(`${day.day}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' })}</small>
            <em>{day.orders} {Number(day.orders) === 1 ? 'order' : 'orders'}</em>
          </div>;
        })}
      </div>}
    </section>
  </main>;
}

function Metric({ label, value }: { label: string; value: number | string | null | undefined }) {
  return <article className="metric-card"><small>{label}</small><b>{typeof value === 'number' ? value.toLocaleString('en-IN') : value ?? '—'}</b></article>;
}