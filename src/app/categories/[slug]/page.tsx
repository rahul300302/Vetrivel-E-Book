import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import CategoryBooks from './category-books';
import CategoryArt from './category-art';
import { getActiveCategoryBySlug, getPublishedProductsByCategory, getPublishedRatings } from '@/lib/supabase';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getActiveCategoryBySlug(slug);
  return category ? { title: category.name_ta || category.name_en || category.name, description: category.description || `Browse books in ${category.name}.` } : { title: 'Category not found' };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = await getActiveCategoryBySlug(slug);
  if (!category) notFound();
  const products = await getPublishedProductsByCategory(category.id);
  const ratings = await getPublishedRatings(products.flatMap(product => product.editions!.map(e=>e.id)));
  const ratingGroups = new Map<string, { count: number; total: number }>();
  for (const rating of ratings) {
    const key = products.find(b=>b.editions!.some(e=>e.id===rating.product_id))!.id;
    const group = ratingGroups.get(key) ?? { count: 0, total: 0 };
    group.count += 1; group.total += rating.rating; ratingGroups.set(key, group);
  }
  const ratingSummary = Object.fromEntries(products.map(product => { const group = ratingGroups.get(product.id); return [product.id, { count: group?.count ?? 0, average: group ? group.total / group.count : null }]; }));
  const label = category.name_ta || category.name_en || category.name;
  return <main className="category-detail-page">
    <Link href="/categories" className="back-link"><ArrowLeft size={17}/> All categories</Link>
    <header className="category-detail-heading"><CategoryArt src={category.image_url} label={label}/><div><span className="section-kicker">BROWSE COLLECTION</span><h1 lang={category.name_ta ? 'ta' : undefined}>{label}</h1>{category.description && <p>{category.description}</p>}{products.length>0 && <span className="category-detail-count">{products.length} {products.length === 1 ? 'book' : 'books'} in this category</span>}</div><Link href="/categories" className="category-back-all">Categories <ArrowRight size={16}/></Link></header>
    <CategoryBooks products={products} categoryName={label} ratings={ratingSummary}/>
  </main>;
}
