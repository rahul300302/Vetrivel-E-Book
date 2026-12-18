'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Search, Star, MessageCircle, Bookmark } from 'lucide-react';
import type { Product } from '@/lib/supabase';
import BookmarkButton from '@/app/wishlist/bookmark-button';
import StoreImage from '@/app/store-image';

const money = (paise: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100);

export default function CategoryBooks({ products, categoryName, ratings }: { products: Product[]; categoryName: string; ratings: Record<string, { count: number; average: number | null }> }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const books = useMemo(() => products.filter(product => `${product.title} ${product.tamil_title ?? ''}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())).sort((a, b) => sort === 'price-low' ? a.price_paise - b.price_paise : sort === 'price-high' ? b.price_paise - a.price_paise : 0), [products, query, sort]);
  return <>
    <div className="category-book-tools"><label className="category-book-search"><Search size={17}/><input aria-label="Search books in this category" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search books in this category"/></label><select aria-label="Sort books" value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Newest first</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select><span>{books.length} {books.length === 1 ? 'book' : 'books'}</span></div>
    {books.length ? <div className="product-grid category-books-grid">{books.map(product => { const discount = product.compare_at_paise && product.compare_at_paise > product.price_paise ? Math.round((1 - product.price_paise / product.compare_at_paise) * 100) : null; return <article className="product-card" key={product.id}><Link href={`/products/${product.slug}`} prefetch={false}><div className="product-cover">{product.cover_url ? <StoreImage src={product.cover_url} alt={product.title} sizes="(max-width:760px) 46vw, (max-width:1100px) 30vw, 23vw"/> : <div className="listing-cover"><small>வெற்றிவேல் மின்னூலகம்</small><b lang="ta">{product.tamil_title || product.title}</b><span>தமிழ் மின்னூல்</span></div>}{discount ? <span className="category-discount">{discount}% off</span> : null}<span className="format-pill">{product.language} · PDF</span></div><div className="product-info"><span className="product-category">{product.language}{product.pages ? ` · ${product.pages} pages` : ''}</span><h3 lang={product.tamil_title ? 'ta' : undefined}>{product.tamil_title || product.title}</h3><p>{product.title}</p><div className="price-row"><b>{money(product.price_paise)}</b>{product.compare_at_paise ? <del>{money(product.compare_at_paise)}</del> : null}</div></div></Link><div className="category-product-actions"><span className="category-rating">{ratings[product.id]?.average ? <><Star size={14} fill="currentColor"/>{ratings[product.id].average!.toFixed(1)} <small>({ratings[product.id].count})</small></> : <span className="no-rating">No reviews yet</span>}</span><BookmarkButton productId={product.id}/><Link className="category-order-link" href={`/products/${product.slug}#order`} prefetch={false}><MessageCircle size={15}/> WhatsApp order</Link><Link className="category-view-link" href={`/products/${product.slug}`} prefetch={false}>View book <ArrowRight size={14}/></Link></div></article>; })}</div> : <div className="empty-products category-empty-books"><BookOpen/><h3>{query ? 'No matching books' : 'Books coming soon'}</h3><p>{query ? 'Try another search in this category.' : `We’re preparing more books for ${categoryName}. Please check back soon.`}</p><Link className="button button-primary" href="/categories"><ArrowLeft size={16}/> Back to categories</Link></div>}
  </>;
}
