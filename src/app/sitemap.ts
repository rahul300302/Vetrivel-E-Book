import type { MetadataRoute } from 'next';
import {getPublishedProducts} from '@/lib/supabase';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{const base=process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000';const products=await getPublishedProducts();return[{url:base,lastModified:new Date(),changeFrequency:'weekly',priority:1},{url:`${base}/products`,lastModified:new Date(),changeFrequency:'daily',priority:.8},...products.map(p=>({url:`${base}/products/${p.slug}`,lastModified:new Date(),changeFrequency:'weekly' as const,priority:.7}))];}
