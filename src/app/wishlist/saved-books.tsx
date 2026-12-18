'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bookmark, BookOpen, Trash2 } from 'lucide-react';
import type { Product } from '@/lib/supabase';
import StoreImage from '@/app/store-image';

const KEY = 'vetrivel-saved-books';
export default function SavedBooks({ products }: { products: Product[] }) {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    const read = () => { try { setIds(JSON.parse(localStorage.getItem(KEY) || '[]') as string[]); } catch { setIds([]); } };
    read(); window.addEventListener('storage', read); window.addEventListener('saved-books-updated', read);
    return () => { window.removeEventListener('storage', read); window.removeEventListener('saved-books-updated', read); };
  }, []);
  const saved = products.filter(product => ids.includes(product.id));
  function remove(id: string) { const next = ids.filter(value => value !== id); setIds(next); localStorage.setItem(KEY, JSON.stringify(next)); window.dispatchEvent(new Event('saved-books-updated')); }
  return <main className="listing saved-page"><div className="listing-top"><span className="section-kicker">YOUR READING LIST</span><h1>Saved <em>books.</em></h1><p>Books you bookmarked on this device.</p></div>{saved.length ? <div className="product-grid">{saved.map(product => <article className="product-card saved-book-card" key={product.id}><Link href={`/products/${product.slug}`} prefetch={false}><div className="product-cover">{product.cover_url ? <StoreImage src={product.cover_url} alt={product.title} sizes="(max-width:760px) 46vw, (max-width:1100px) 30vw, 23vw"/> : <div className="listing-cover"><small>வெற்றிவேல் மின்னூலகம்</small><b lang="ta">{product.tamil_title || product.title}</b><span>தமிழ் மின்னூல்</span></div>}</div><div className="product-info"><span className="product-category">{product.category_name || 'Digital book'}</span><h3 lang="ta">{product.tamil_title || product.title}</h3><p>{product.title}</p></div></Link><button type="button" className="saved-remove" onClick={() => remove(product.id)}><Trash2 size={15}/> Remove</button></article>)}</div> : <div className="empty-products"><Bookmark/><h3>No saved books yet</h3><p>Save a book from its details page to keep it here on this device.</p><Link className="button button-primary" href="/products"><BookOpen size={16}/> Browse all books</Link></div>}</main>;
}
