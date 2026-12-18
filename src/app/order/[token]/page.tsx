import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, Clock3, Download, MessageCircle } from 'lucide-react';
import { getServerSupabase } from '@/lib/supabase';

export const metadata: Metadata = { title: 'Digital order details', robots: { index: false, follow: false } };

export default async function OrderStatus({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [id, ...rest] = token.split('.');
  const secret = process.env.ORDER_TOKEN_SECRET;
  let order: { id: string; product_title_snapshot: string; price_paise_snapshot: number; status: string; tracking_token_hash: string } | null = null;

  if (secret && id && rest.length) {
    const digest = createHmac('sha256', secret).update(token).digest('hex');
    const db = getServerSupabase();
    if (db) {
      const { data } = await db.from('orders')
        .select('id,product_title_snapshot,price_paise_snapshot,status,tracking_token_hash')
        .eq('id', id)
        .maybeSingle();
      if (data?.tracking_token_hash) {
        const actual = Buffer.from(digest, 'hex');
        const expected = Buffer.from(data.tracking_token_hash, 'hex');
        if (actual.length === expected.length && timingSafeEqual(actual, expected)) order = data;
      }
    }
  }

  if (!order) {
    return <main className="status-page">
      <span className="section-kicker">DIGITAL ORDER</span>
      <h1>We couldn’t find this order link.</h1>
      <p>Open the complete private digital-order link from your WhatsApp message, or contact us there for help.</p>
      <Link href="/products" className="button button-primary">Browse books</Link>
    </main>;
  }

  const completed = ['paid', 'fulfilled'].includes(order.status);
  const label = order.status === 'pending' ? 'Waiting for WhatsApp confirmation'
    : order.status === 'awaiting_payment' ? 'Awaiting payment confirmation'
      : order.status === 'paid' ? 'Payment confirmed'
        : order.status === 'fulfilled' ? 'Digital book delivered'
          : order.status === 'cancelled' ? 'Order cancelled' : 'Order update';

  return <main className="status-page">
    <span className="status-icon">{completed ? <CheckCircle2/> : <Clock3/>}</span>
    <span className="section-kicker">YOUR DIGITAL ORDER</span>
    <h1>{label}</h1>
    <p className="status-book">{order.product_title_snapshot}</p>
    <p>Reference <b>{order.id.slice(0, 8).toUpperCase()}</b> · ₹{Math.round(order.price_paise_snapshot / 100)}</p>
    <p className="status-help">{completed
      ? 'Keep this private page to access your digital order and ebook download.'
      : 'Your request is saved. Continue the conversation on WhatsApp to confirm payment and receive your ebook.'}</p>
    {completed && <Link href={`/api/download/${encodeURIComponent(token)}`} className="button button-primary download-ebook"><Download size={17}/> Download your eBook</Link>}
    <Link href="/products" className="text-link"><MessageCircle size={16}/> Browse more books</Link>
  </main>;
}
