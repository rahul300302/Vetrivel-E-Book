'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { HomeBannerBook } from '@/lib/supabase';

const PLACEHOLDER = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 700"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#10291b"/><stop offset="1" stop-color="#385943"/></linearGradient></defs><rect width="1600" height="700" fill="url(#g)"/><circle cx="1220" cy="200" r="250" fill="#ffffff" fill-opacity=".04"/><path d="M760 480c180-220 280-170 440-300 85-70 170-60 270-130v650H760z" fill="#d4af37" fill-opacity=".08"/></svg>')}`;

export function resolveBannerImages(book: HomeBannerBook, defaultBanner?: string, defaultMobileBanner?: string) {
  const desktop = [...new Set([book.desktop_banner_url, book.category?.image_url, defaultBanner, PLACEHOLDER].filter((value): value is string => Boolean(value)))];
  const mobile = [...new Set([book.mobile_banner_url, book.desktop_banner_url, book.category?.image_url, defaultMobileBanner, defaultBanner, PLACEHOLDER].filter((value): value is string => Boolean(value)))];
  return { desktop, mobile };
}

function money(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100);
}

export default function LatestBooksCarousel({ books, defaultBanner, defaultMobileBanner }: { books: HomeBannerBook[]; defaultBanner?: string; defaultMobileBanner?: string }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const touchStart = useRef<number | null>(null);
  const pointerStart = useRef<number | null>(null);
  const didDrag = useRef(false);
  const multiple = books.length > 1;

  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateViewport = () => { setMobile(media.matches); setImageIndex(0); };
    const updateMotion = () => setReducedMotion(motion.matches);
    const updateVisibility = () => setHidden(document.hidden);
    updateViewport(); updateMotion(); updateVisibility();
    media.addEventListener('change', updateViewport);
    motion.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => { media.removeEventListener('change', updateViewport); motion.removeEventListener('change', updateMotion); document.removeEventListener('visibilitychange', updateVisibility); };
  }, []);

  const next = useCallback(() => { setActive(index => (index + 1) % books.length); setImageIndex(0); }, [books.length]);
  const previous = useCallback(() => { setActive(index => (index - 1 + books.length) % books.length); setImageIndex(0); }, [books.length]);

  useEffect(() => {
    if (!multiple || paused || hovered || focused || hidden || reducedMotion) return;
    const timer = window.setInterval(next, 5000);
    return () => window.clearInterval(timer);
  }, [multiple, paused, hovered, focused, hidden, reducedMotion, next]);

  const current = books[active];
  const images = useMemo(() => current ? resolveBannerImages(current, defaultBanner, defaultMobileBanner)[mobile ? 'mobile' : 'desktop'] : [mobile ? defaultMobileBanner : defaultBanner, defaultBanner, PLACEHOLDER].filter((value): value is string => Boolean(value)), [current, defaultBanner, defaultMobileBanner, mobile]);
  const source = images[Math.min(imageIndex, images.length - 1)] || PLACEHOLDER;
  const keyboard = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight' && multiple) { event.preventDefault(); next(); }
    if (event.key === 'ArrowLeft' && multiple) { event.preventDefault(); previous(); }
    if (event.key === ' ') { event.preventDefault(); setPaused(value => !value); }
  };
  const controls = (event: React.MouseEvent) => event.preventDefault();

  return <section className="latest-carousel" aria-label="Latest published books" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }} onKeyDown={keyboard} onPointerDown={event => { if (event.pointerType === 'mouse' && event.button === 0) { pointerStart.current = event.clientX; didDrag.current = false; } }} onPointerUp={event => { if (pointerStart.current === null) return; const distance = event.clientX - pointerStart.current; if (Math.abs(distance) > 45 && multiple) { didDrag.current = true; distance < 0 ? next() : previous(); } pointerStart.current = null; }} onClickCapture={event => { if (didDrag.current) { event.preventDefault(); event.stopPropagation(); didDrag.current = false; } }} onTouchStart={event => { touchStart.current = event.touches[0]?.clientX ?? null; }} onTouchEnd={event => { const end = event.changedTouches[0]?.clientX; if (touchStart.current !== null && end !== undefined && Math.abs(end - touchStart.current) > 45 && multiple) end < touchStart.current ? next() : previous(); touchStart.current = null; }}>
    <div className="latest-carousel-track" aria-live="off">
      {current ? <article className="latest-slide" key={current.id}>
        <img className={`latest-slide-art${source === current.category?.image_url ? ' is-category-art' : ''}`} src={source} alt="" onError={() => setImageIndex(index => Math.min(index + 1, images.length - 1))} style={{ objectPosition: `${mobile ? current.mobile_banner_position : current.desktop_banner_position || 'center'}` }} />
        <div className="latest-slide-shade" />
        <Link className="latest-slide-link" href={`/products/${current.slug}`} aria-label={`View ${current.title}`} />
        <div className="latest-slide-copy">
          <span className="latest-kicker">LATEST BOOKS</span>
          <h1>{current.title}</h1>{current.tamil_title && current.tamil_title !== current.title && <p className="latest-tamil-title" lang="ta">{current.tamil_title}</p>}
          <p className="latest-facts">{current.language} · {current.format ?? 'PDF'}{current.pages ? ` · ${current.pages} pages` : ''}</p>
          <div className="latest-prices"><strong>{money(current.price_paise)}</strong>{current.compare_at_paise ? <del>{money(current.compare_at_paise)}</del> : null}</div>
          <Link className="latest-view-button" href={`/products/${current.slug}`}>View book <ArrowRight size={20} /></Link>
        </div>
      </article> : <article className="latest-slide latest-empty"><img className="latest-slide-art" src={source} alt="" onError={() => setImageIndex(index => Math.min(index + 1, images.length - 1))}/><div className="latest-slide-shade"/><div className="latest-slide-copy"><span className="latest-kicker">WELCOME</span><h1>வெற்றிவேல் மின்னூலகம்</h1><p className="latest-facts">Meaningful Tamil books, chosen with care.</p><Link className="latest-view-button" href="/categories">Browse categories <ArrowRight size={20}/></Link></div></article>}
    </div>
    {multiple && <>
      <button className="latest-arrow latest-arrow-prev" type="button" aria-label="Previous book" onMouseDown={controls} onClick={previous}><ArrowLeft size={20}/></button>
      <button className="latest-arrow latest-arrow-next" type="button" aria-label="Next book" onMouseDown={controls} onClick={next}><ArrowRight size={20}/></button>
      <div className="latest-carousel-bottom"><div className="latest-dots" aria-label="Choose a book">{books.map((book, index) => <button key={book.id} type="button" className={index === active ? 'is-active' : ''} aria-label={`Show book ${index + 1}: ${book.title}`} aria-current={index === active ? 'true' : undefined} onMouseDown={controls} onClick={() => { setActive(index); setImageIndex(0); }}/>)}</div><button className="latest-pause" type="button" aria-label={paused ? 'Resume automatic slides' : 'Pause automatic slides'} onMouseDown={controls} onClick={() => setPaused(value => !value)}>{paused ? <Play size={14}/> : <Pause size={14}/>}</button></div>
    </>}
    {current && <Link className="latest-hidden-link" href={`/products/${current.slug}`} tabIndex={-1} aria-hidden="true"><ArrowUpRight size={1}/></Link>}
  </section>;
}
