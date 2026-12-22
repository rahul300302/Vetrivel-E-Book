'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import type { Product } from '@/lib/supabase';
import { formatInrPaise } from '@/lib/format';
import SampleButton from './sample-button';
import BoundBook from './bound-book';
import BookmarkButton from './wishlist/bookmark-button';
import OrderForm from './products/[slug]/order-form';

export default function ProductCard({book, rating, promotion}:{
  book:Product; rating?:{average:number|null;count:number}; promotion?:string
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open,setOpen] = useState(false);
  const href='/products/'+book.slug;
  const editions=book.editions ?? [book];
  const original=book.compare_at_paise;
  const cover=<div className="book-cover"><BoundBook book={book} sizes="(max-width:767px) 38vw, (max-width:1023px) 24vw, 220px"/></div>;
  return <article className="book-card">
    <Link href={href} prefetch={false} aria-label={'View '+book.title}>
      {cover}
      <div className="book-copy">
        <small title={promotion || book.category_name || ''}>{promotion || book.category_name || 'Digital book'}</small>
        <small>{editions.map(e=>e.language).join(' / ')}</small>
        <h3 lang="ta">{book.tamil_title || book.title}</h3>
        <p>{book.title}</p>
        <small>{editions.some(e=>e.price_paise!==book.price_paise) ? book.language+' price' : 'PDF'}</small>
        <div className="book-price"><strong>{formatInrPaise(book.price_paise)}</strong>
          {original && original>book.price_paise ? <><del>{formatInrPaise(original)}</del>
          <span>{Math.round(100*(1-book.price_paise/original))}% off</span></> : null}
        </div>
      </div>
    </Link>
    {book.has_sample && <SampleButton title={book.title} language={book.language} url={'/api/samples/'+encodeURIComponent(book.slug)} icon/>}
    <div className="book-actions">
      <div><small>{rating?.average ? '★ '+rating.average.toFixed(1)+' ('+rating.count+')' : rating ? 'No reviews yet' : 'Save book'}</small>
        <BookmarkButton productId={editions[0].id} aliases={editions.map(e=>e.id)}/></div>
      <button className="button button-whatsapp" onClick={()=>{setOpen(true);dialog.current?.showModal()}}>WhatsApp Order</button>
      <Link className="button button-primary" href={href} prefetch={false}>View Book</Link>
    </div>
    <dialog className="book-dialog" ref={dialog} aria-label={'Order '+book.title} onClose={()=>setOpen(false)}>
      {open && <><button className="cancel-order" onClick={()=>dialog.current?.close()}>Close ×</button>
        {cover}<h2>{book.title}</h2><OrderForm book={book} modal/></>}
    </dialog>
  </article>;
}
