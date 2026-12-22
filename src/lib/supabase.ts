import { catalogue, groups } from './books';
import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { cache } from 'react';
import { PUBLIC_CATALOGUE_TAG } from './public-catalogue';
import { sanitizePublicDescription } from './format';

export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, options) => fetch(input, {
        ...options,
        next: { revalidate: 300, tags: [PUBLIC_CATALOGUE_TAG] },
      }),
    },
  });
}

export function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type Product = {
  editions?: Product[];
  id: string; slug: string; title: string; tamil_title: string | null;
  description: string | null; price_paise: number; compare_at_paise: number | null;
  cover_url: string | null; language: string; pages: number | null;
  category_id: string | null; format: string; gallery_urls?: string[];
  category_name?: string | null; featured?: boolean; has_sample?: boolean; has_alternate_sample?: boolean;
};

export type HomeBannerBook = Pick<Product, 'id' | 'slug' | 'title' | 'tamil_title' | 'price_paise' | 'compare_at_paise' | 'language' | 'pages' | 'cover_url'> & {
  has_sample: boolean;
  banner_title: string | null;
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
  book_count?: number;
};

export type PublicOffer = { id: string; name: string; discount_percent: number | null; ends_at: string | null; product: Pick<Product, 'slug' | 'title' | 'tamil_title' | 'cover_url' | 'price_paise' | 'compare_at_paise'> | null };

export type PublicRating = { product_id: string; rating: number };

export async function getPublishedProducts(): Promise<Product[]> {
  const db = getSupabase();
  if (!db) return [];
  const columns = 'id,slug,title,tamil_title,description,price_paise,compare_at_paise,cover_url,language,pages,format,category_id,featured,sample_path,categories(name)';
  const fetchBooks = (extra:string) => db.from('products').select(columns+extra)
    .eq('status','published').order('created_at',{ascending:false});
  let result = await fetchBooks(',gallery_urls,alternate_sample_path');
  if (result.error) result = await fetchBooks(',gallery_urls');
  if (result.error) result = await fetchBooks('');
  if (result.error) return [];
  const products = (result.data ?? []).map(({sample_path,alternate_sample_path,categories,...p}:any)=>({
    ...p, description:sanitizePublicDescription(p.description), gallery_urls:p.gallery_urls??[],
    has_sample:Boolean(sample_path), has_alternate_sample:Boolean(alternate_sample_path),
    category_name:(Array.isArray(categories)?categories[0]:categories)?.name??null
  }));
  return catalogue<Product>(products);
}

export async function getPublicSettings(): Promise<Record<string,string>> {
  const db=getSupabase();
  if(!db)return {};
  const {data}=await db.from('site_settings').select('key,value').in('key', [
    'whatsapp_number', 'store.whatsapp', 'store.name', 'store.tamil_name', 'store.logo_url',
    'store.bio', 'store.instagram', 'store.youtube', 'store.facebook', 'store.default_banner_url',
    'store.hero_desktop_image', 'store.hero_mobile_image', 'announcement_enabled',
    'announcement_text', 'announcement_link',
  ]);
  return Object.fromEntries((data??[]).map((row:{key:string;value:unknown})=>[row.key,typeof row.value==='string'?row.value:String(row.value??'')]));
}

export async function getLatestBannerBooks(): Promise<HomeBannerBook[]> {
  const db = getSupabase();
  if (!db) return [];
  const columns = 'category_id,id,slug,title,tamil_title,price_paise,compare_at_paise,language,pages,format,cover_url,sample_path';
  const latest = (fields: string) => db.from('products').select(fields)
    .eq('status', 'published')
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(6);
  const details = `${columns},desktop_banner_url,mobile_banner_url,desktop_banner_position,mobile_banner_position,categories(name,image_url)`;
  const current = await latest(`${details},banner_title`);
  if (!current.error) return catalogue((current.data ?? []).map(toHomeBannerBook)).slice(0,3);

  // Deployments that have not added the short title can still use their saved art.
  const withoutShortTitle = await latest(details);
  if (!withoutShortTitle.error) return catalogue((withoutShortTitle.data ?? []).map(toHomeBannerBook)).slice(0,3);

  const legacy = await db.from('products')
    .select(`${columns},categories(name,image_url)`)
    .eq('status', 'published').order('created_at', { ascending: false }).limit(6);
  return catalogue((legacy.data ?? []).map(toHomeBannerBook)).slice(0,3);
}

function toHomeBannerBook(row: any): HomeBannerBook {
  const { categories, sample_path, ...book } = row;
  return {
    ...book,
    has_sample:Boolean(sample_path),
    banner_title: 'banner_title' in row ? row.banner_title : row.slug === 'ayyappan-tamil-ebook' ? 'Ayyappan' : null,
    desktop_banner_url: row.desktop_banner_url ?? null,
    mobile_banner_url: row.mobile_banner_url ?? null,
    desktop_banner_position: row.desktop_banner_position ?? 'center top',
    mobile_banner_position: row.mobile_banner_position ?? 'center top',
    category: Array.isArray(categories) ? categories[0] ?? null : categories ?? null,
  };
}

export async function getActiveCategories():Promise<PublicCategory[]> {
  const [categories,extra]=await Promise.all([readCategories(),memberships()]);
  if(!extra.size)return categories;
  return Promise.all(categories.map(async c=>({...c,book_count:(await getPublishedProductsByCategory(c.id)).length})));
}
async function readCategories(): Promise<PublicCategory[]> {
  const db = getSupabase();
  if (!db) return [];
  const { data, error } = await db.from('categories')
    .select('id,name,name_ta,name_en,slug,description,image_url,display_order,sort_order,products(slug,language,category_id)')
    .eq('active', true).eq('products.status', 'published')
    .order('display_order', { ascending: true, nullsFirst: false }).order('sort_order', { ascending: true }).order('name', { ascending: true });
  if (error) {
    const { data: legacy, error: legacyError } = await db.from('categories')
      .select('id,name,slug,description,image_url,sort_order,products(slug,language,category_id)').eq('active', true).eq('products.status', 'published')
      .order('sort_order', { ascending: true }).order('name', { ascending: true });
    if (legacyError) return [];
    return (legacy ?? []).map(row => ({ ...row, name_ta: null, name_en: null, display_order: null, book_count: groups(row.products).length }));
  }
  return (data ?? []).map((row:any)=>({...row,book_count:Array.isArray(row.products)?groups(row.products).length:0})) as PublicCategory[];
}

export async function getCurrentOffers(): Promise<PublicOffer[]> {
  const db = getSupabase();
  if (!db) return [];
  const [offerResult, books] = await Promise.all([
    db.from('offers').select('id,name,discount_percent,starts_at,ends_at,products(slug,title,tamil_title,cover_url,price_paise,compare_at_paise,status)')
      .eq('active', true).order('ends_at', { ascending: true, nullsFirst: false }),
    getPublishedProductsForRequest(),
  ]);
  const configured: PublicOffer[] = (offerResult.data ?? []).flatMap((row: any) => {
    const product = Array.isArray(row.products) ? row.products[0] : row.products;
    if (!product || product.status !== 'published' || (row.starts_at && new Date(row.starts_at) > new Date()) || (row.ends_at && new Date(row.ends_at) <= new Date())) return [];
    const { status: _status, ...publicProduct } = product;
    return [{ id: row.id, name: row.name, discount_percent: row.discount_percent, ends_at: row.ends_at, product: publicProduct }];
  });
  const configuredSlugs = new Set(configured.map(offer => offer.product?.slug));
  const markedDown: PublicOffer[] = books.flatMap(b=>b.editions ?? [b]).filter((product:any) => Number(product.compare_at_paise) > Number(product.price_paise) && !configuredSlugs.has(product.slug)).map((product:any) => ({
    id: `price-${product.id}`, name: 'Special price', discount_percent: Math.round((1 - Number(product.price_paise) / Number(product.compare_at_paise)) * 100), ends_at: null,
    product: { slug: product.slug, title: product.title, tamil_title: product.tamil_title, cover_url: product.cover_url, price_paise: product.price_paise, compare_at_paise: product.compare_at_paise },
  }));
  const seen = new Set<string>();
  return [...configured, ...markedDown].filter(offer=>{
    const slug = offer.product?.slug;
    const key = books.find(b=>b.editions?.some(e=>e.slug===slug))?.slug ?? slug;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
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

export const getPublishedProductsForRequest = cache(getPublishedProducts);
export const getPublicSettingsForRequest = cache(getPublicSettings);
export const getLatestBannerBooksForRequest = cache(getLatestBannerBooks);
export const getActiveCategoriesForRequest = cache(getActiveCategories);

export type PublicReview = { id: string; customer_name: string; rating: number; title: string | null; body: string; verified_purchase: boolean; created_at: string };
export type PublicComment = { id: string; customer_name: string; body: string; admin_reply: string | null; created_at: string };
export const getPublishedProductFeedback = cache(async (productId: string): Promise<{ reviews: PublicReview[]; comments: PublicComment[] }> => {
  const db = getSupabase();
  if (!db) return { reviews: [], comments: [] };
  const [reviews, comments] = await Promise.all([
    db.from('public_product_reviews').select('id,customer_name,rating,title,body,verified_purchase,created_at').eq('product_id', productId).order('created_at', { ascending: false }).limit(20),
    db.from('public_product_comments').select('id,customer_name,body,admin_reply,created_at').eq('product_id', productId).order('created_at', { ascending: false }).limit(20),
  ]);
  return { reviews: (reviews.data ?? []) as PublicReview[], comments: (comments.data ?? []) as PublicComment[] };
});

export const getActiveCategoryBySlug = cache(async (slug: string): Promise<PublicCategory | null> => {
  const categories = await getActiveCategoriesForRequest();
  return categories.find(category => category.slug === slug) ?? null;
});

const memberships = cache(async()=>{
  const db=getSupabase();
  const {data} = await db?.from('products').select('id,additional_category_ids').eq('status','published').neq('additional_category_ids','{}') ?? {};
  return new Map<string,string[]>((data??[]).map(row=>[row.id,row.additional_category_ids]));
});

export const getPublishedProductsByCategory = cache(async (categoryId:string):Promise<Product[]>=>{
  const [books,extra]=await Promise.all([getPublishedProductsForRequest(),memberships()]);
  return books.filter(b=>b.category_id===categoryId || b.editions?.some(e=>extra.get(e.id)?.includes(categoryId)));
});
