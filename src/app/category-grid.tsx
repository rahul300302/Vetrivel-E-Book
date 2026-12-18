'use client';
import Link from 'next/link';
import { ArrowRight, Boxes } from 'lucide-react';
import { useState } from 'react';
import type { PublicCategory } from '@/lib/supabase';

export default function CategoryGrid({ categories }: { categories: PublicCategory[] }) {
  if (!categories.length) return <div className="category-empty"><Boxes size={22}/><p>New collections are coming soon.</p><Link href="/products">Browse all books <ArrowRight size={16}/></Link></div>;
  return <div className="category-grid">
    {categories.map(category => <Link className="category-card" href={`/categories/${category.slug}`} key={category.id}>
      <CategoryPhoto src={category.image_url} name={category.name}/>
      <span className="category-card-name" lang={category.name_ta ? 'ta' : undefined}>{category.name_ta || category.name_en || category.name}<ArrowRight size={16}/></span>
    </Link>)}
  </div>;
}

function CategoryPhoto({ src, name }: { src: string | null; name: string }) {
  const [broken, setBroken] = useState(false);
  return <span className="category-card-art">{src && !broken ? <img src={src} alt={`${name} category`} loading="lazy" onError={() => setBroken(true)}/> : <span className="category-card-fallback"><Boxes size={30}/></span>}</span>;
}
