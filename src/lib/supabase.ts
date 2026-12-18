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
  category_id: string | null; format: string; gallery_urls?: string[];
  category_name?: string | null; featured?: boolean; has_sample?: boolean;
};

export type HomeBannerBook = Pick<Product, 'id' | 'slug' | 'title' | 'tamil_title' | 'price_paise' | 'compare_at_paise' | 'language' | 'pages' | 'cover_url'> & {
  desktop_banner_url: string | null;
  mobile_banner_url: string | null;
  desktop_banner_position: string;
  mobile_banner_position: string;
  format: string;
  category: { name: string; image_url: string | null } | null;
};

export type PublicCategory = {
  id: string;
  name: string;
  name_ta: string | null;
  name_en: string | null;
  slug: string;
  description: string | null;
  image_url: string | null;
  display_order: number | null;
  sort_order: number;
};

export type PublicOffer = { id: string; name: string; discount_percent: number | null; ends_at: string | null; product: Pick<Product, 'slug' | 'title' | 'tamil_title' | 'cover_url' | 'price_paise' | 'compare_at_paise'> | null };

export type PublicRating = { product_id: string; rating: number };

export async function getPublishedProducts(): Promise<Product[]> {
  const db = getSupabase();
  if (!db) return [];
  const { data, error } = await db.from('products').select('id,slug,title,tamil_title,description,price_paise,compare_at_paise,cover_url,language,pages,format,category_id,featured,sample_path,gallery_urls,categories(name)').eq('status', 'published').order('created_at', { ascending: false });
  if (error) {
    const { data: legacy, error: legacyError } = await db.from('products').select('id,slug,title,tamil_title,description,price_paise,compare_at_paise,cover_url,language,pages,format,category_id,featured,sample_path,categories(name)').eq('status', 'published').order('created_at', { ascending: false });
    if (legacyError) return [];
    return (legacy ?? []).map((p: any) => ({ ...p, gallery_urls: [], has_sample: Boolean(p.sample_path), sample_path: undefined, category_name: Array.isArray(p.categories) ? p.categories[0]?.name ?? null : p.categories?.name ?? null }));
  }
  return (data ?? []).map((p: any) => ({ ...p, has_sample:Boolean(p.sample_path), sample_path:undefined, category_name: Array.isArray(p.categories) ? p.categories[0]?.name ?? null : p.categories?.name ?? null }));
}

export async function getPublicSettings(): Promise<Record<string,string>> {
  const db=getSupabase();
  if(!db)return {};
  const {data}=await db.from('site_settings').select('key,value');
  return Object.fromEntries((data??[]).map((row:{key:string;value:unknown})=>[row.key,typeof row.value==='string'?row.value:String(row.value??'')]));
}

export async function getLatestBannerBooks(): Promise<HomeBannerBook[]> {
  const db = getSupabase();
  if (!db) return [];
  const { data, error } = await db.from('products')
    .select('id,slug,title,tamil_title,price_paise,compare_at_paise,language,pages,format,cover_url,desktop_banner_url,mobile_banner_url,desktop_banner_position,mobile_banner_position,categories(name,image_url)')
    .eq('status', 'published')
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(3);
  if (error) {
    const { data: legacy, error: legacyError } = await db.from('products')
      .select('id,slug,title,tamil_title,price_paise,compare_at_paise,language,pages,format,cover_url,category_id,categories(name,image_url)')
      .eq('status', 'published').order('created_at', { ascending: false }).limit(3);
    if (legacyError) return [];
    return (legacy ?? []).map((row: any) => ({ ...row, desktop_banner_url: null, mobile_banner_url: null, desktop_banner_position: 'center', mobile_banner_position: 'center', category: Array.isArray(row.categories) ? row.categories[0] ?? null : row.categories ?? null, categories: undefined }));
  }
  return (data ?? []).map((row: any) => ({
    ...row,
    category: Array.isArray(row.categories) ? row.categories[0] ?? null : row.categories ?? null,
    categories: undefined,
  }));
}

export async function getActiveCategories(): Promise<PublicCategory[]> {
  const db = getSupabase();
  if (!db) return [];
  const { data, error } = await db.from('categories')
    .select('id,name,name_ta,name_en,slug,description,image_url,display_order,sort_order')
    .eq('active', true)
    .order('display_order', { ascending: true, nullsFirst: false }).order('sort_order', { ascending: true }).order('name', { ascending: true });
  if (error) {
    const { data: legacy, error: legacyError } = await db.from('categories')
      .select('id,name,slug,description,image_url,sort_order').eq('active', true)
      .order('sort_order', { ascending: true }).order('name', { ascending: true });
    if (legacyError) return [];
    return (legacy ?? []).map((row: any) => ({ ...row, name_ta: null, name_en: null })) as PublicCategory[];
  }
  return (data ?? []) as PublicCategory[];
}

export async function getCurrentOffers(): Promise<PublicOffer[]> {
  const db = getSupabase();
  if (!db) return [];
  const { data, error } = await db.from('offers')
    .select('id,name,discount_percent,ends_at,products(slug,title,tamil_title,cover_url,price_paise,compare_at_paise,status)')
    .eq('active', true)
    .or(`starts_at.is.null,starts_at.lte.${new Date().toISOString()}`)
    .order('ends_at', { ascending: true, nullsFirst: false });
  if (error) { console.error('Could not load current offers:', error.message); return []; }
  return (data ?? []).flatMap((row: any) => {
    const product = Array.isArray(row.products) ? row.products[0] : row.products;
    if (!product || product.status !== 'published' || (row.ends_at && new Date(row.ends_at) <= new Date())) return [];
    const { status: _status, ...publicProduct } = product;
    return [{ id: row.id, name: row.name, discount_percent: row.discount_percent, ends_at: row.ends_at, product: publicProduct }];
  });
}

export async function getPublishedRatings(productIds: string[]): Promise<PublicRating[]> {
  if (!productIds.length) return [];
  const db = getSupabase();
  if (!db) return [];
  const { data, error } = await db.from('public_product_ratings').select('product_id,rating').in('product_id', productIds);
  if (error) { console.error('Could not load approved ratings:', error.message); return []; }
  return (data ?? []) as PublicRating[];
}
