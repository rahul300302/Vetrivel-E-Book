import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
export const requireAdmin = cache(async function requireAdmin() {
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect('/admin/login');
  const {data:profile,error}=await supabase.from('profiles').select('role,display_name').eq('id',user.id).maybeSingle();
  if(error||profile?.role!=='admin') redirect('/admin/login?error=unauthorized');
  return {supabase,user,profile};
});