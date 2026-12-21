'use client';

import ProductCard from '@/app/product-card';
import { matches } from '@/lib/books';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Search } from 'lucide-react';
import type { Product } from '@/lib/supabase';


export default function CategoryBooks({ products, categoryName, ratings }: { products: Product[]; categoryName: string; ratings: Record<string, { count: number; average: number | null }> }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const books = useMemo(() => products.filter(product=>matches(product,query)).sort((a, b) => sort === 'price-low' ? a.price_paise - b.price_paise : sort === 'price-high' ? b.price_paise - a.price_paise : 0), [products, query, sort]);
  if (!products.length) return <section className="empty-products"><BookOpen/><h2>Coming soon</h2><p>We’re preparing books for {categoryName}.</p><Link className="button button-primary" href="/products">Browse Other Books</Link><Link href="/categories">Back to Categories</Link></section>;
  return <>
    <div className="category-book-tools"><label className="category-book-search"><Search size={17}/><input aria-label="Search books in this category" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search books in this category"/></label><select aria-label="Sort books" value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Newest first</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select><span>{books.length} {books.length === 1 ? 'book' : 'books'}</span></div>
    {books.length ? <div className="product-grid category-books-grid">{books.map(book=><ProductCard key={book.id} book={book} rating={ratings[book.id]}/>)}</div> : <div className="empty-products category-empty-books"><BookOpen/><h3>{query ? 'No matching books' : 'Books coming soon'}</h3><p>{query ? 'Try another search in this category.' : `We’re preparing more books for ${categoryName}. Please check back soon.`}</p><Link className="button button-primary" href="/categories"><ArrowLeft size={16}/> Back to categories</Link></div>}
  </>;
}
