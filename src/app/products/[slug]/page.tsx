import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, BookOpen, ShieldCheck } from 'lucide-react';
import { getPublishedProducts } from '@/lib/supabase';
import OrderForm from './order-form';
import BookmarkButton from '@/app/wishlist/bookmark-button';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = (await getPublishedProducts()).find(item => item.slug === slug);
  return product ? { title: product.tamil_title || product.title, description: product.description ?? `Read ${product.title}, a Tamil digital book from Vetrivel-EBook.` } : { title: 'Book not found' };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = (await getPublishedProducts()).find(item => item.slug === slug);
  if (!product) notFound();
  const price = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

  return <main className="detail-page">
    <Link href="/products" className="back-link"><ArrowLeft size={17}/> All books</Link>
    <div className="detail-grid">
      <div className="detail-art"><div className="detail-cover-frame">{product.cover_url ? <img src={product.cover_url} alt={product.title}/> : <div className="listing-cover"><small>வெற்றிவேல் மின்னூலகம்</small><b lang="ta">{product.tamil_title || product.title}</b><span>தமிழ் மின்னூல்</span></div>}</div>{product.gallery_urls?.length ? <div className="detail-gallery" aria-label="More book images">{product.gallery_urls.map((image,index)=><img key={`${image}-${index}`} src={image} alt={`${product.title} image ${index+1}`} loading="lazy"/>)}</div> : null}</div>
      <div className="detail-copy">
        <span className="detail-category">{product.category_name || 'DIGITAL BOOK'} · {product.language.toUpperCase()}</span>
        <h1 lang="ta">{product.tamil_title || product.title}</h1>
        <p className="detail-english">{product.title}</p>
        <BookmarkButton productId={product.id}/>
        <div className="detail-price"><strong>{price.format(product.price_paise / 100)}</strong>{product.compare_at_paise ? <><del>{price.format(product.compare_at_paise / 100)}</del><span className="detail-offer">Special price</span></> : null}</div>
        <div className="detail-facts"><span><BookOpen size={19}/>{product.pages ? `${product.pages} pages` : 'Digital edition'}</span><span><ShieldCheck size={19}/>Secure delivery</span></div>
        {product.has_sample&&<a className="button preview-button" href={`/api/samples/${encodeURIComponent(product.slug)}`} target="_blank" rel="noreferrer"><BookOpen size={18}/> Preview sample pages</a>}
        <div className="purchase-bar" id="order"><OrderForm productId={product.id}/></div>
        <p className="detail-description">{product.description || 'A carefully prepared Tamil digital book, made to read at your own pace. Order simply through WhatsApp and we will help you with delivery.'}</p>
        <small className="privacy-note">Your details are used only to process and support this order.</small>
      </div>
    </div>
  </main>;
}
