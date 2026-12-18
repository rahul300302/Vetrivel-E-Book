import { redirect } from 'next/navigation';
import { getPublicSettings } from '@/lib/supabase';
import { normalizeIndianWhatsApp } from '@/lib/format';

export default async function OrdersPage() {
  const settings = await getPublicSettings();
  const phone = normalizeIndianWhatsApp(settings.whatsapp_number) || normalizeIndianWhatsApp(settings['store.whatsapp']);
  if (phone) redirect(`https://wa.me/${phone}`);
  redirect('/#browse-categories');
}
