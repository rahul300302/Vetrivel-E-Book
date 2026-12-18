import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import CategoryGrid from '@/app/category-grid';
import { getActiveCategories } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Browse categories' };

export default async function CategoriesPage() {
  const categories = await getActiveCategories();
  return <main className="category-directory"><Link href="/" className="back-link"><ArrowLeft size={17}/> Home</Link><header className="category-page-heading"><span className="section-kicker">FIND YOUR NEXT READ</span><h1>Browse categories</h1><p lang="ta">வகைகளைத் தேர்வு செய்யுங்கள்</p></header><CategoryGrid categories={categories}/></main>;
}
