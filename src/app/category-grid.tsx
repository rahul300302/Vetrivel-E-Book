
import Link from 'next/link';
import { ArrowRight, Boxes } from 'lucide-react';

import type { PublicCategory } from '@/lib/supabase';
import StoreImage from './store-image';

export default function CategoryGrid({ categories }: { categories: PublicCategory[] }) {
  if (!categories.length) return <div className="category-empty"><Boxes size={22}/><p>New collections are coming soon.</p><Link href="/products">Browse all books <ArrowRight size={16}/></Link></div>;
  return <div className="category-grid">
    {categories.map(category => <Link className="category-card" href={`/categories/${category.slug}`} prefetch={false} key={category.id}>
      <CategoryPhoto src={category.image_url} name={category.name}/>
      <span className="category-card-name" lang={category.name_ta ? 'ta' : undefined}>{category.name_ta || category.name_en || category.name}<ArrowRight size={16}/></span>
      {category.book_count===0&&<span className="category-coming-soon">Coming soon</span>}
    </Link>)}
  </div>;
}

function CategoryPhoto({ src, name }: { src: string | null; name: string }) {

  return <span className="category-card-art">{src ? <StoreImage src={src} alt={`${name} category`} sizes="(max-width: 760px) 42vw, (max-width: 1100px) 28vw, (max-width: 1440px) 16vw, 210px"/> : <span className="category-card-fallback"><Boxes size={30}/></span>}</span>;
}
