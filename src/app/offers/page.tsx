import ProductCard from '@/app/product-card';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Gift } from 'lucide-react';
import { getPublishedProductsForRequest, getCurrentOffers } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Current offers' };
export default async function OffersPage() {
  const [offers,books] = await Promise.all([getCurrentOffers(),getPublishedProductsForRequest()]);
  return <main className="listing offers-page"><div className="listing-top"><span className="section-kicker">A LITTLE SOMETHING EXTRA</span><h1>Current <em>offers.</em></h1><p>Browse current promotions from Vetrivel-EBook.</p></div>{offers.length ? <div className="product-grid">{offers.map(offer=>{
    const book=books.find(b=>b.editions?.some(e=>e.slug===offer.product?.slug));
    const edition=book?.editions?.find(e=>e.slug===offer.product?.slug);
    return book && edition && <ProductCard key={book.id} book={{...book,...edition,title:book.title,id:book.id}} promotion={offer.name+(offer.ends_at?' · Ends '+new Date(offer.ends_at).toLocaleDateString('en-IN'):'')}/>;
  })}</div> : <div className="empty-products"><Gift/><h3>No active offers right now</h3><p>Check back later or explore all available books.</p><Link className="button button-primary" href="/products">Browse all books <ArrowRight size={16}/></Link></div>}</main>;
}
