'use client';

import ProductCard from '@/app/product-card';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bookmark, BookOpen } from 'lucide-react';
import type { Product } from '@/lib/supabase';

const KEY = 'vetrivel-saved-books';
export default function SavedBooks({ products }: { products: Product[] }) {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    const read = () => { try { setIds(JSON.parse(localStorage.getItem(KEY) || '[]') as string[]); } catch { setIds([]); } };
    read(); window.addEventListener('storage', read); window.addEventListener('saved-books-updated', read);
    return () => { window.removeEventListener('storage', read); window.removeEventListener('saved-books-updated', read); };
  }, []);
  const saved = products.filter(product => product.editions?.some(e=>ids.includes(e.id)));
  return <main className="listing saved-page"><div className="listing-top"><span className="section-kicker">YOUR READING LIST</span><h1>Saved <em>books.</em></h1><p>Books you bookmarked on this device.</p></div>{saved.length ? <div className="product-grid">{saved.map(book=><ProductCard key={book.id} book={book}/>)}</div> : <div className="empty-products"><Bookmark/><h3>No saved books yet</h3><p>Save a book from its details page to keep it here on this device.</p><Link className="button button-primary" href="/products"><BookOpen size={16}/> Browse all books</Link></div>}</main>;
}
