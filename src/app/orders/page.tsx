import { redirect } from 'next/navigation';
import { getPublicSettings } from '@/lib/supabase';

export default async function OrdersPage() {
  const settings = await getPublicSettings();
  const phone = (settings['store.whatsapp'] || settings.whatsapp_number || '').replace(/\D/g, '');
  if (phone) redirect(`https://wa.me/${phone}`);
  redirect('/#browse-categories');
}
