import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createHmac } from 'node:crypto';
import { getServerSupabase } from '@/lib/supabase';
import { formatInrPaise, normalizeIndianWhatsApp } from '@/lib/format';

const schema = z.object({
  requestId: z.string().uuid(),
  productId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(20).regex(/^[+0-9 ()-]+$/),
});

export async function POST(request: Request) {
  const input = schema.safeParse(await request.json().catch(() => null));
  const phone = input.success && normalizeIndianWhatsApp(input.data.phone);
  if (!input.success || !phone) {
    return NextResponse.json({ error: 'Please enter a valid name and Indian WhatsApp number.' }, { status: 400 });
  }

  const db = getServerSupabase();
  const secret = process.env.ORDER_TOKEN_SECRET;
  if (!db || !secret) {
    return NextResponse.json({ error: 'Ordering is temporarily unavailable. Please try again later.' }, { status: 503 });
  }

  const { requestId, productId, name } = input.data;
  const orderId = requestId.toLowerCase();
  const signature = createHmac('sha256', secret).update(`order-link:${orderId}`).digest('base64url');
  const token = `${orderId}.${signature}`;
  const tokenHash = createHmac('sha256', secret).update(token).digest('hex');
  const [productResult, settingsResult] = await Promise.all([
    db.from('products').select('id,title,tamil_title,price_paise').eq('id', productId).eq('status', 'published').maybeSingle(),
    db.from('site_settings').select('key,value').in('key', ['whatsapp_number', 'store.whatsapp']),
  ]);
  const settings = Object.fromEntries((settingsResult.data ?? []).map(row => [row.key, String(row.value ?? '')]));
  const whatsappNumber = normalizeIndianWhatsApp(settings.whatsapp_number) || normalizeIndianWhatsApp(settings['store.whatsapp']);
  if (!whatsappNumber) {
    return NextResponse.json({ error: 'The store has not finished configuring WhatsApp orders.' }, { status: 503 });
  }

  const product = productResult.data;
  const columns = 'product_id,customer_name,customer_phone,product_title_snapshot,price_paise_snapshot,tracking_token_hash';
  let saved;
  if (product) {
    const result = await db.from('orders').upsert({
      id: orderId,
      customer_name: name,
      customer_phone: phone,
      product_id: product.id,
      product_title_snapshot: product.tamil_title || product.title,
      price_paise_snapshot: product.price_paise,
      status: 'pending',
      tracking_token_hash: tokenHash,
    }, { onConflict: 'id', ignoreDuplicates: true }).select(columns).maybeSingle();
    if (result.error) {
      return NextResponse.json({ error: 'We could not save your order. Please try again.' }, { status: 500 });
    }
    saved = result.data;
  }
  if (!saved) {
    const result = await db.from('orders').select(columns).eq('id', orderId).maybeSingle();
    if (result.error || productResult.error && !result.data) {
      return NextResponse.json({ error: 'Ordering is temporarily unavailable. Please try again.' }, { status: 503 });
    }
    saved = result.data;
  }
  if (!saved) return NextResponse.json({ error: 'This book is not available right now.' }, { status: 404 });
  if (saved.product_id !== productId || saved.customer_name !== name || saved.customer_phone !== phone || saved.tracking_token_hash !== tokenHash) {
    return NextResponse.json({ error: 'This order reference belongs to a different submission.' }, { status: 409 });
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const digitalOrderLink = new URL(`/order/${encodeURIComponent(token)}`, site).href;
  const message = `வணக்கம்! ${saved.product_title_snapshot} மின்னூலை ஆர்டர் செய்ய விரும்புகிறேன்.\nOrder reference: ${orderId.slice(0, 8).toUpperCase()}\nDigital order details and ebook download: ${digitalOrderLink}\nபெயர்: ${name}\nவிலை: ${formatInrPaise(saved.price_paise_snapshot)}\nதொடர்பு எண்: ${phone}`;
  return NextResponse.json({
    whatsappUrl: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`,
  }, { headers: { 'Cache-Control': 'private, no-store' } });
}