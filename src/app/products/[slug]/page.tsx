import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowLeft, BookOpen, ShieldCheck } from 'lucide-react';
import { getPublishedProductBySlug, getPublishedProductFeedback } from '@/lib/supabase';
import { formatInrPaise } from '@/lib/format';
import StoreImage from '@/app/store-image';
import OrderForm from './order-form';
import ProductDescription from './product-description';
import BookmarkButton from '@/app/wishlist/bookmark-button';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);
  return product ? { title: product.tamil_title || product.title, description: product.description ?? `Read ${product.title}, a Tamil digital book from Vetrivel-EBook.` } : { title: 'Book not found' };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);
  if (!product) notFound();

  return <main className="detail-page">
    <Link href="/products" className="back-link"><ArrowLeft size={17}/> All books</Link>
    <div className="detail-grid">
      <div className="detail-art"><div className="detail-cover-frame">{product.cover_url ? <StoreImage src={product.cover_url} alt={product.title} sizes="(max-width:760px) 80vw, 360px" fit="contain"/> : <div className="listing-cover"><small>வெற்றிவேல் மின்னூலகம்</small><b lang="ta">{product.tamil_title || product.title}</b><span>தமிழ் மின்னூல்</span></div>}</div>{product.gallery_urls?.length ? <div className="detail-gallery" aria-label="More book images">{product.gallery_urls.map((image,index)=><span className="gallery-thumb" key={`${image}-${index}`}><StoreImage src={image} alt={`${product.title} image ${index+1}`} sizes="76px"/></span>)}</div> : null}</div>
      <div className="detail-copy">
        <span className="detail-category">{product.category_name || 'DIGITAL BOOK'} · {product.language.toUpperCase()}</span>
        <h1 lang="ta">{product.tamil_title || product.title}</h1>
        <p className="detail-english">{product.title}</p>
        <BookmarkButton productId={product.id}/>
        <div className="detail-price"><strong>{formatInrPaise(product.price_paise)}</strong>{product.compare_at_paise && product.compare_at_paise > product.price_paise ? <><del>{formatInrPaise(product.compare_at_paise)}</del><span className="detail-offer">Special price</span></> : null}</div>
        <div className="detail-facts"><span><BookOpen size={19}/>{product.pages ? `${product.pages} ${product.pages === 1 ? 'page' : 'pages'}` : 'Digital edition'}</span><span><ShieldCheck size={19}/>Secure delivery</span></div>
        {product.has_sample&&<a className="button preview-button" href={`/api/samples/${encodeURIComponent(product.slug)}`} target="_blank" rel="noreferrer"><BookOpen size={18}/> Preview sample pages</a>}
        <div className="purchase-bar" id="order"><OrderForm productId={product.id}/></div>
        <ProductDescription text={product.description || 'A carefully prepared Tamil digital book, made to read at your own pace. Order simply through WhatsApp and we will help you with delivery.'}/>
        <small className="privacy-note">Your details are used only to process and support this order.</small>
      </div>
    </div>
    <Suspense fallback={null}><ReaderFeedback productId={product.id}/></Suspense>
  </main>;
}

async function ReaderFeedback({ productId }: { productId: string }) {
  const { reviews, comments } = await getPublishedProductFeedback(productId);
  return <section className="reader-feedback" aria-labelledby="reader-feedback-title">
    <h2 id="reader-feedback-title">Reader reviews and comments</h2>
    {!reviews.length && !comments.length && <p>No reviews or comments have been published yet.</p>}
    {reviews.map(review => <article key={review.id}>
      <h3>{review.title || review.customer_name}</h3>
      <small>{review.title ? `${review.customer_name} · ` : ''}{review.rating} / 5{review.verified_purchase ? ' · Verified purchase' : ''}</small>
      <p>{review.body}</p>
    </article>)}
    {comments.map(comment => <article key={comment.id}>
      <h3>{comment.customer_name}</h3>
      <p>{comment.body}</p>
      {comment.admin_reply && <p><strong>Store reply</strong> {comment.admin_reply}</p>}
    </article>)}
  </section>;
}
