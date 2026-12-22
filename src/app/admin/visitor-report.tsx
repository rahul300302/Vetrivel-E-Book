import type {SupabaseClient} from '@supabase/supabase-js';
import {requireAdmin} from '@/lib/supabase/admin';
import {revalidatePath} from 'next/cache';

async function remove(data:FormData){
  'use server';
  const {supabase}=await requireAdmin();
  const {error}=await supabase.from('sample_contacts').delete().eq('id',String(data.get('id')));
  if(error)throw Error('Could not delete enquiry');
  revalidatePath('/admin/analytics');
}

type Counts={views:number;samples:number;clicks:number};
type Traffic=Counts & {
  visits:number;visitors:number;today:number;week:number;month:number;active:number;average:number;
  books:(Counts & {book:string})[];
  breakdown:{label:string;value:string;visits:number}[];
};

export default async function VisitorReport({db}:{db:SupabaseClient}){
  const [report,contacts]=await Promise.all([
    db.rpc('store_traffic'),
    db.from('sample_contacts').select('id,name,email,book,language,created_at')
      .order('created_at',{ascending:false}).limit(50)
  ]);
  const t=report.data as Traffic;
  if(!t || contacts.error)return <p>Visitor reporting unavailable. Check migration 0012 and admin permissions.</p>;
  const stats={'Active · 5 min':t.active,'Visits today':t.today,'Visits · 7 days':t.week,
    'Visits · 30 days':t.month,'Visits · 90 days':t.visits,'Unique browsers · 90 days':t.visitors,
    'Page views · 30 days':t.views,'Avg. visible time · 30 days':t.average+'s',
    'Sample loads · 30 days':t.samples,'WhatsApp handoffs · 30 days':t.clicks};
  return <section className="traffic-report">
    <h2>Store visitors</h2>
    <p>Opted-in browsers only · India time · <a href="/admin/analytics">Refresh counts</a></p>
    <div className="metric-grid">{Object.entries(stats).map(([label,value])=>
      <article className="metric-card" key={label}><small>{label}</small><b>{value}</b></article>)}</div>
    <h3>Book activity · Last 30 days</h3>
    {t.books.length?<div style={{overflowX:'auto'}}><table>
      <thead><tr><th>Book</th><th>Views</th><th>Samples</th><th>Handoffs</th></tr></thead>
      <tbody>{t.books.map(b=><tr key={b.book}><td>{b.book}</td><td>{b.views}</td><td>{b.samples}</td><td>{b.clicks}</td></tr>)}</tbody>
    </table></div>:<p>No book activity yet.</p>}
    <div className="traffic-groups">{Array.from(new Set(t.breakdown.map(d=>d.label))).map(label=>
      <div key={label}><strong>{label} · 30 days</strong>
        {t.breakdown.filter(d=>d.label===label).map(d=><div key={d.value}>{d.value} · {d.visits}</div>)}
      </div>)}</div>
    <h3>Sample enquiries</h3>
    <p>Latest 50 voluntary requests. Addresses are unverified. Reply only about the requested book.</p>
    {!contacts.data.length && <p>No enquiries yet.</p>}
    {contacts.data.map(c=><article className="traffic-contact" key={c.id}>
      <strong>{c.name}</strong> · <a href={'mailto:'+encodeURIComponent(c.email).replace('%40','@')}>{c.email}</a>
      <p>{c.book} · {c.language} · {new Date(c.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</p>
      <details><summary>Delete enquiry</summary><form action={remove}>
        <input type="hidden" name="id" value={c.id}/><button>Confirm permanent deletion</button>
      </form></details>
    </article>)}
  </section>;
}
