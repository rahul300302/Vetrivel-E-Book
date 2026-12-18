import { createClient } from '@supabase/supabase-js';

export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type Product = {
  id: string; slug: string; title: string; tamil_title: string | null;
  description: string | null; price_paise: number; compare_at_paise: number | null;
  cover_url: string | null; language: string; pages: number | null;
  category_name?: string | null; featured?: boolean; has_sample?: boolean;
};

export async function getPublishedProducts(): Promise<Product[]> {
  const db = getSupabase();
  if (!db) return [];
  const { data } = await db.from('products').select('id,slug,title,tamil_title,description,price_paise,compare_at_paise,cover_url,language,pages,featured,sample_path,categories(name)').eq('status', 'published').order('created_at', { ascending: false });
  return (data ?? []).map((p: any) => ({ ...p, has_sample:Boolean(p.sample_path), sample_path:undefined, category_name: p.categories?.name ?? null }));
}

export async function getPublicSettings(): Promise<Record<string,string>> {
  const db=getSupabase();
  if(!db)return {};
  const {data}=await db.from('site_settings').select('key,value');
  return Object.fromEntries((data??[]).map((row:{key:string;value:unknown})=>[row.key,typeof row.value==='string'?row.value:String(row.value??'')]));
}
