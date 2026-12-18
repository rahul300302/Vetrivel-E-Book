import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Gift } from 'lucide-react';
import { getCurrentOffers } from '@/lib/supabase';
import StoreImage from '@/app/store-image';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Current offers' };
export default async function OffersPage() {
  const offers = await getCurrentOffers();
  return <main className="listing offers-page"><div className="listing-top"><span className="section-kicker">A LITTLE SOMETHING EXTRA</span><h1>Current <em>offers.</em></h1><p>Browse current promotions from Vetrivel-EBook.</p></div>{offers.length ? <div className="offers-grid">{offers.map(offer => offer.product && <Link className="offer-card" href={`/products/${offer.product.slug}`} prefetch={false} key={offer.id}><div className="offer-card-cover">{offer.product.cover_url ? <StoreImage src={offer.product.cover_url} alt={offer.product.title} sizes="(max-width:600px) 90px, 118px"/> : <Gift size={34}/>}</div><div><span className="section-kicker">{offer.discount_percent ? `${offer.discount_percent}% offer` : 'SPECIAL OFFER'}</span><h2>{offer.name}</h2><p lang={offer.product.tamil_title ? 'ta' : undefined}>{offer.product.tamil_title || offer.product.title}</p>{offer.ends_at && <small>Ends {new Date(offer.ends_at).toLocaleDateString('en-IN')}</small>}<span className="offer-card-link">View book <ArrowRight size={16}/></span></div></Link>)}</div> : <div className="empty-products"><Gift/><h3>No active offers right now</h3><p>Check back later or explore all available books.</p><Link className="button button-primary" href="/products">Browse all books <ArrowRight size={16}/></Link></div>}</main>;
}
