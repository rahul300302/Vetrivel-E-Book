import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import CategoryBooks from './category-books';
import CategoryArt from './category-art';
import { getActiveCategories, getPublishedProducts, getPublishedRatings } from '@/lib/supabase';

type Props = { params: Promise<{ slug: string }> };
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = (await getActiveCategories()).find(item => item.slug === slug);
  return category ? { title: category.name_ta || category.name_en || category.name, description: category.description || `Browse books in ${category.name}.` } : { title: 'Category not found' };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const [categories, allProducts] = await Promise.all([getActiveCategories(), getPublishedProducts()]);
  const category = categories.find(item => item.slug === slug);
  if (!category) notFound();
  const products = allProducts.filter(product => product.category_id === category.id);
  const ratings = await getPublishedRatings(products.map(product => product.id));
  const ratingSummary = Object.fromEntries(products.map(product => {
    const matching = ratings.filter(rating => rating.product_id === product.id);
    return [product.id, { count: matching.length, average: matching.length ? matching.reduce((total, item) => total + item.rating, 0) / matching.length : null }];
  }));
  const label = category.name_ta || category.name_en || category.name;
  return <main className="category-detail-page">
    <Link href="/categories" className="back-link"><ArrowLeft size={17}/> All categories</Link>
    <header className="category-detail-heading"><CategoryArt src={category.image_url} label={label}/><div><span className="section-kicker">BROWSE COLLECTION</span><h1 lang={category.name_ta ? 'ta' : undefined}>{label}</h1>{category.description && <p>{category.description}</p>}<span className="category-detail-count">{products.length} {products.length === 1 ? 'book' : 'books'} in this category</span></div><Link href="/categories" className="category-back-all">Categories <ArrowRight size={16}/></Link></header>
    <CategoryBooks products={products} categoryName={label} ratings={ratingSummary}/>
  </main>;
}
