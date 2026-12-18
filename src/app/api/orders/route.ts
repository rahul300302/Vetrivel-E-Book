import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createHmac, randomBytes } from 'node:crypto';
import { getServerSupabase } from '@/lib/supabase';
const schema=z.object({productId:z.string().uuid(),name:z.string().trim().min(2).max(80),phone:z.string().trim().min(8).max(20).regex(/^[+0-9 ()-]+$/)});
export async function POST(request: Request) {
	const input = schema.safeParse(await request.json().catch(() => null));
	if (!input.success) {
		return NextResponse.json({ error: 'Please enter a valid name and WhatsApp number.' }, { status: 400 });
	}

	const db = getServerSupabase();
	const secret = process.env.ORDER_TOKEN_SECRET;
	if (!db || !secret) {
		return NextResponse.json({ error: 'Ordering is temporarily unavailable. Please try again later.' }, { status: 503 });
	}

	const { data: product, error } = await db.from('products')
		.select('id,title,tamil_title,price_paise,slug,status')
		.eq('id', input.data.productId)
		.eq('status', 'published')
		.single();
	if (error || !product) {
		return NextResponse.json({ error: 'This book is not available right now.' }, { status: 404 });
	}

	const { data: settings } = await db.from('site_settings').select('value').eq('key', 'whatsapp_number').maybeSingle();
	const whatsappNumber = String(settings?.value ?? '').replace(/\D/g, '');
	if (!whatsappNumber) {
		return NextResponse.json({ error: 'The store has not finished configuring WhatsApp orders.' }, { status: 503 });
	}

	const orderId = crypto.randomUUID();
	const token = `${orderId}.${randomBytes(32).toString('base64url')}`;
	const tokenHash = createHmac('sha256', secret).update(token).digest('hex');
	const customerPhone = input.data.phone.replace(/\D/g, '');
	const { error: insertError } = await db.from('orders').insert({
		id: orderId,
		customer_name: input.data.name,
		customer_phone: customerPhone,
		product_id: product.id,
		product_title_snapshot: product.tamil_title || product.title,
		price_paise_snapshot: product.price_paise,
		status: 'pending',
		tracking_token_hash: tokenHash,
	});
	if (insertError) {
		return NextResponse.json({ error: 'We could not save your order. Please try again.' }, { status: 500 });
	}

	// This private link is for the digital order receipt and ebook download—not parcel tracking.
	const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
	const digitalOrderLink = `${site}/order/${encodeURIComponent(token)}`;
	const message = `வணக்கம்! ${product.tamil_title || product.title} மின்னூலை ஆர்டர் செய்ய விரும்புகிறேன்.\nOrder reference: ${orderId.slice(0, 8).toUpperCase()}\nDigital order details and ebook download: ${digitalOrderLink}\nபெயர்: ${input.data.name}\nவிலை: ₹${Math.round(product.price_paise / 100)}\nதொடர்பு எண்: ${customerPhone}`;
	return NextResponse.json({ whatsappUrl: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}` });
}
