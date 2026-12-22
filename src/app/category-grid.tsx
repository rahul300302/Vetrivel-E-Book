
import Link from 'next/link';
import { ArrowRight, Boxes } from 'lucide-react';

import type { PublicCategory } from '@/lib/supabase';
import StoreImage from './store-image';

const shortNames:Record<string,string>={
  'tamil-devotional-books':'Devotional',
  'ai-technology-ebooks':'AI & Tech',
  'government-exam-preparation':'அரசுத் தேர்வுகள்',
  'psychology-self-improvement':'உளவியல்',
  'software-career':'மென்பொருள்',
  'social-media-content':'சமூக ஊடகம்',
  'tamil-historical-stories':'வரலாற்றுக் கதைகள்',
  'traditional-cooking':'சமையல்'
};

export default function CategoryGrid({ categories, compact=false }: { categories: PublicCategory[]; compact?:boolean }) {
  if (!categories.length) return <div className="category-empty"><Boxes size={22}/><p>New collections are coming soon.</p><Link href="/products">Browse all books <ArrowRight size={16}/></Link></div>;
  return <div className="category-grid">
    {categories.map(category => <Link className="category-card" href={`/categories/${category.slug}`} prefetch={false} key={category.id}>
      <CategoryPhoto src={category.image_url} name={category.name}/>
      <span className="category-card-name" lang={category.name_ta ? 'ta' : undefined}><span className="category-full">{category.name_ta || category.name_en || category.name}</span>
        {compact && <span className="category-short" aria-hidden="true">{shortNames[category.slug] || category.name_ta || category.name_en || category.name}</span>}
        <ArrowRight size={16}/></span>
      {category.book_count===0&&<span className="category-coming-soon">Coming soon</span>}
    </Link>)}
  </div>;
}

function CategoryPhoto({ src, name }: { src: string | null; name: string }) {

  return <span className="category-card-art">{src ? <StoreImage src={src} alt={`${name} category`} sizes="(max-width: 760px) 42vw, (max-width: 1100px) 28vw, (max-width: 1440px) 16vw, 210px"/> : <span className="category-card-fallback"><Boxes size={30}/></span>}</span>;
}
