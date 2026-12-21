import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import { getPublishedProductsForRequest, getPublishedProductFeedback } from '@/lib/supabase';
import StoreImage from '@/app/store-image';
import OrderForm from './order-form';
import ProductDescription from './product-description';
import BookmarkButton from '@/app/wishlist/bookmark-button';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = (await getPublishedProductsForRequest()).find(b=>b.editions?.some(e=>e.slug===slug));
  return product ? { title: product.tamil_title || product.title, description: product.description ?? `Read ${product.title}, a digital book from Vetrivel-EBook.` } : { title: 'Book not found' };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = (await getPublishedProductsForRequest()).find(b=>b.editions?.some(e=>e.slug===slug));
  if (!product) notFound();
  const initial = product.editions!.find(e=>e.slug===slug)!;

  return <main className="detail-page">
    <Link href="/products" className="back-link"><ArrowLeft size={17}/> All books</Link>
    <div className="detail-grid">
      <div className="detail-art"><div className="detail-cover-frame">{product.cover_url ? <StoreImage src={product.cover_url} alt={product.title} sizes="(max-width:760px) 80vw, 360px" fit="contain"/> : <div className="listing-cover"><small>வெற்றிவேல் மின்னூலகம்</small><b lang="ta">{product.tamil_title || product.title}</b><span>தமிழ் மின்னூல்</span></div>}</div>{product.gallery_urls?.length ? <div className="detail-gallery" aria-label="More book images">{product.gallery_urls.map((image,index)=><span className="gallery-thumb" key={`${image}-${index}`}><StoreImage src={image} alt={`${product.title} image ${index+1}`} sizes="76px"/></span>)}</div> : null}</div>
      <div className="detail-copy">
        <span className="detail-category">{product.category_name || 'DIGITAL BOOK'} · {product.editions?.map(e=>e.language).join(' / ')}</span>
        <h1 lang="ta">{product.tamil_title || product.title}</h1>
        <p className="detail-english">{product.title}</p>
        <BookmarkButton productId={product.id} aliases={product.editions?.map(e=>e.id)}/>
        <div id="order"><OrderForm book={product} initialSlug={slug}/></div>
        <ProductDescription text={initial.description || 'A carefully prepared digital book, made to read at your own pace. Order simply through WhatsApp and we will help you with delivery.'}/>
        <small className="privacy-note">Your details are used only to process and support this order.</small>
      </div>
    </div>
    <Suspense fallback={null}><ReaderFeedback ids={product.editions!.map(e=>e.id)}/></Suspense>
  </main>;
}

async function ReaderFeedback({ ids }: { ids: string[] }) {
  const feedback = await Promise.all(ids.map(id=>getPublishedProductFeedback(id)));
  const reviews = feedback.flatMap(f=>f.reviews), comments = feedback.flatMap(f=>f.comments);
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
