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
  id: string; slug: string; title: string; tamil_title: string | null;
  description: string | null; price_paise: number; compare_at_paise: number | null;
  cover_url: string | null; language: string; pages: number | null;
  category_id: string | null; format: string; gallery_urls?: string[];
  category_name?: string | null; featured?: boolean; has_sample?: boolean;
};

export type HomeBannerBook = Pick<Product, 'id' | 'slug' | 'title' | 'tamil_title' | 'price_paise' | 'compare_at_paise' | 'language' | 'pages' | 'cover_url'> & {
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
  const { data, error } = await db.from('products').select('id,slug,title,tamil_title,description,price_paise,compare_at_paise,cover_url,language,pages,format,category_id,featured,sample_path,gallery_urls,categories(name)').eq('status', 'published').order('created_at', { ascending: false });
  if (error) {
    const { data: legacy, error: legacyError } = await db.from('products').select('id,slug,title,tamil_title,description,price_paise,compare_at_paise,cover_url,language,pages,format,category_id,featured,sample_path,categories(name)').eq('status', 'published').order('created_at', { ascending: false });
    if (legacyError) return [];
    return (legacy ?? []).map((p: any) => ({ ...p, description: sanitizePublicDescription(p.description), gallery_urls: [], has_sample: Boolean(p.sample_path), sample_path: undefined, category_name: Array.isArray(p.categories) ? p.categories[0]?.name ?? null : p.categories?.name ?? null }));
  }
  const products=(data ?? []).map((p:any)=>({...p,description:sanitizePublicDescription(p.description),has_sample:Boolean(p.sample_path),sample_path:undefined,category_name:Array.isArray(p.categories)?p.categories[0]?.name??null:p.categories?.name??null}));
  return products;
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
  const columns = 'id,slug,title,tamil_title,price_paise,compare_at_paise,language,pages,format,cover_url';
  const latest = (fields: string) => db.from('products').select(fields)
    .eq('status', 'published')
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(3);
  const details = `${columns},desktop_banner_url,mobile_banner_url,desktop_banner_position,mobile_banner_position,categories(name,image_url)`;
  const current = await latest(`${details},banner_title`);
  if (!current.error) return (current.data ?? []).map(toHomeBannerBook);

  // Deployments that have not added the short title can still use their saved art.
  const withoutShortTitle = await latest(details);
  if (!withoutShortTitle.error) return (withoutShortTitle.data ?? []).map(toHomeBannerBook);

  const legacy = await db.from('products')
    .select(`${columns},categories(name,image_url)`)
    .eq('status', 'published').order('created_at', { ascending: false }).limit(3);
  return (legacy.data ?? []).map(toHomeBannerBook);
}

function toHomeBannerBook(row: any): HomeBannerBook {
  const { categories, ...book } = row;
  return {
    ...book,
    banner_title: 'banner_title' in row ? row.banner_title : row.slug === 'ayyappan-tamil-ebook' ? 'Ayyappan' : null,
    desktop_banner_url: row.desktop_banner_url ?? null,
    mobile_banner_url: row.mobile_banner_url ?? null,
    desktop_banner_position: row.desktop_banner_position ?? 'center top',
    mobile_banner_position: row.mobile_banner_position ?? 'center top',
    category: Array.isArray(categories) ? categories[0] ?? null : categories ?? null,
  };
}

export async function getActiveCategories(): Promise<PublicCategory[]> {
  const db = getSupabase();
  if (!db) return [];
  const { data, error } = await db.from('categories')
    .select('id,name,name_ta,name_en,slug,description,image_url,display_order,sort_order,products(count)')
    .eq('active', true).eq('products.status', 'published')
    .order('display_order', { ascending: true, nullsFirst: false }).order('sort_order', { ascending: true }).order('name', { ascending: true });
  if (error) {
    const { data: legacy, error: legacyError } = await db.from('categories')
      .select('id,name,slug,description,image_url,sort_order,products(count)').eq('active', true).eq('products.status', 'published')
      .order('sort_order', { ascending: true }).order('name', { ascending: true });
    if (legacyError) return [];
    return (legacy ?? []).map(row => ({ ...row, name_ta: null, name_en: null, display_order: null, book_count: Number(row.products[0]?.count ?? 0) }));
  }
  return (data ?? []).map((row:any)=>({...row,book_count:Array.isArray(row.products)?Number(row.products[0]?.count??0):0})) as PublicCategory[];
}

export async function getCurrentOffers(): Promise<PublicOffer[]> {
  const db = getSupabase();
  if (!db) return [];
  const [offerResult, productResult] = await Promise.all([
    db.from('offers').select('id,name,discount_percent,starts_at,ends_at,products(slug,title,tamil_title,cover_url,price_paise,compare_at_paise,status)')
      .eq('active', true).order('ends_at', { ascending: true, nullsFirst: false }),
    db.from('products').select('id,slug,title,tamil_title,cover_url,price_paise,compare_at_paise').eq('status', 'published').not('compare_at_paise', 'is', null).order('created_at', { ascending: false }),
  ]);
  const configured: PublicOffer[] = (offerResult.data ?? []).flatMap((row: any) => {
    const product = Array.isArray(row.products) ? row.products[0] : row.products;
    if (!product || product.status !== 'published' || (row.starts_at && new Date(row.starts_at) > new Date()) || (row.ends_at && new Date(row.ends_at) <= new Date())) return [];
    const { status: _status, ...publicProduct } = product;
    return [{ id: row.id, name: row.name, discount_percent: row.discount_percent, ends_at: row.ends_at, product: publicProduct }];
  });
  const configuredSlugs = new Set(configured.map(offer => offer.product?.slug));
  const markedDown: PublicOffer[] = (productResult.data ?? []).filter((product:any) => Number(product.compare_at_paise) > Number(product.price_paise) && !configuredSlugs.has(product.slug)).map((product:any) => ({
    id: `price-${product.id}`, name: 'Special price', discount_percent: Math.round((1 - Number(product.price_paise) / Number(product.compare_at_paise)) * 100), ends_at: null,
    product: { slug: product.slug, title: product.title, tamil_title: product.tamil_title, cover_url: product.cover_url, price_paise: product.price_paise, compare_at_paise: product.compare_at_paise },
  }));
  return [...configured, ...markedDown];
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

export const getPublishedProductBySlug = cache(async (slug: string): Promise<Product | null> => {
  const db = getSupabase();
  if (!db) return null;
  const { data, error } = await db.from('products')
    .select('id,slug,title,tamil_title,description,price_paise,compare_at_paise,cover_url,language,pages,format,category_id,featured,sample_path,gallery_urls,categories(name)')
    .eq('slug', slug).eq('status', 'published').maybeSingle();
  if (error) {
    const { data: legacy, error: legacyError } = await db.from('products')
      .select('id,slug,title,tamil_title,description,price_paise,compare_at_paise,cover_url,language,pages,format,category_id,featured,sample_path,categories(name)')
      .eq('slug', slug).eq('status', 'published').maybeSingle();
    if (legacyError || !legacy) return null;
    return { ...legacy, description: sanitizePublicDescription(legacy.description), gallery_urls: [], has_sample: Boolean(legacy.sample_path), sample_path: undefined, category_name: categoryName(legacy.categories) } as Product;
  }
  if (!data) return null;
  return { ...data, description: sanitizePublicDescription(data.description), has_sample: Boolean(data.sample_path), sample_path: undefined, category_name: categoryName(data.categories) } as Product;
});

function categoryName(category: { name: string } | { name: string }[] | null) {
  return (Array.isArray(category) ? category[0] : category)?.name ?? null;
}

export const getActiveCategoryBySlug = cache(async (slug: string): Promise<PublicCategory | null> => {
  const categories = await getActiveCategoriesForRequest();
  return categories.find(category => category.slug === slug) ?? null;
});

export const getPublishedProductsByCategory = cache(async (categoryId: string): Promise<Product[]> => {
  const db = getSupabase();
  if (!db) return [];
  const { data, error } = await db.from('products')
    .select('id,slug,title,tamil_title,description,price_paise,compare_at_paise,cover_url,language,pages,format,category_id,featured,sample_path,categories(name)')
    .eq('category_id', categoryId).eq('status', 'published').order('created_at', { ascending: false });
  if (error) return [];
  return (data ?? []).map((p:any)=>({...p,description:sanitizePublicDescription(p.description),has_sample:Boolean(p.sample_path),sample_path:undefined,category_name:Array.isArray(p.categories)?p.categories[0]?.name??null:p.categories?.name??null})) as Product[];
});
