'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageCircle, LoaderCircle } from 'lucide-react';
import type { Product } from '@/lib/supabase';
import {trackBook} from '@/app/visitor-insights';
import SampleButton from '@/app/sample-button';
import { formatInrPaise, normalizeIndianWhatsApp } from '@/lib/format';

export default function OrderForm({ book, initialSlug, modal=false }: { book: Product; initialSlug?: string; modal?: boolean }) {
  const [language,choose] = useState('');
  const edition = language ? book.editions?.find(e=>e.language===language) : book.editions?.find(e=>e.slug===initialSlug) ?? book;
  const sample = edition?.has_sample ? '/api/samples/'+encodeURIComponent(edition.slug)
    : !edition && language && book.has_alternate_sample
      ? '/api/samples/'+encodeURIComponent(book.slug)+'?language='+language : null;
  const original = edition?.compare_at_paise;
  const productId = book.id;
  const price = edition?.price_paise ?? null;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [handoff, setHandoff] = useState('');
  const submitting = useRef(false);
  const attempt = useRef<{ details: string; id: string } | null>(null);

  useEffect(() => {
    if (modal) return;
    const syncHash = () => { if (window.location.hash === '#order') setOpen(true); };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [modal]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!language || submitting.current) return;
    setError('');
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name')).trim();
    const phone = normalizeIndianWhatsApp(String(fields.get('phone')));
    if (!phone) {
      setError('Enter a valid 10-digit Indian WhatsApp number.');
      return;
    }
    const details = JSON.stringify({ productId, language, price, name, phone });
    if (attempt.current?.details !== details) attempt.current = { details, id: crypto.randomUUID() };
    submitting.current = true;
    setBusy(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, language, price, name, phone, requestId: attempt.current.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not start your order.');
      setHandoff(data.whatsappUrl);
      trackBook('whatsapp',book.slug);
      window.location.assign(data.whatsappUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return <>
    {edition ? <>
      <div className="detail-price"><strong>{formatInrPaise(edition.price_paise)}</strong>
        {original && original>edition.price_paise ? <><del>{formatInrPaise(original)}</del>
        <span className="detail-offer">Special price · {Math.round(100*(1-edition.price_paise/original))}% off</span></> : null}
      </div>
      <div className="detail-facts">PDF {edition.pages ? ' · '+edition.pages+' pages' : ''} · {edition.language}</div>
    </> : <p>Ask us to confirm availability and price on WhatsApp.</p>}
    <fieldset className="languages" disabled={busy || !!handoff}>
      <legend>Select Book Language <small lang="ta">புத்தகத்தின் மொழியைத் தேர்வு செய்யவும்</small></legend>
      {['Tamil','English'].map(value=><label key={value}>
        <input type="radio" name="language" checked={value===language} onChange={()=>{choose(value);setError('')}}/>
        {value==='Tamil'?'தமிழ் / Tamil':value}
      </label>)}
    </fieldset>
    {sample && <SampleButton title={book.title} language={language || edition?.language || book.language} url={sample}/>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {!open || !language ? <button className="button button-whatsapp" onClick={()=>language ? setOpen(true) : setError('Please select your preferred book language. புத்தகத்தின் மொழியைத் தேர்வு செய்யவும்.')}><MessageCircle size={18}/>{edition?'Order on WhatsApp':'Enquire on WhatsApp'}</button> :
  <form className="order-form" onSubmit={submit}>
    <label>Your name<input name="name" required minLength={2} maxLength={80} autoComplete="name" placeholder="Name" readOnly={busy || !!handoff}/></label>
    <label>WhatsApp number<input name="phone" type="tel" required maxLength={20} autoComplete="tel" placeholder="+91 98765 43210" readOnly={busy || !!handoff}/></label>

    {handoff ? <a className="button button-whatsapp" href={handoff}><MessageCircle size={18}/> Continue to WhatsApp</a> :
      <button className="button button-whatsapp" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17}/> : <MessageCircle size={18}/>} {busy ? 'Preparing order…' : 'Continue to WhatsApp'}</button>}
    <button type="button" className="cancel-order" disabled={busy} onClick={() => { setOpen(false); setHandoff(''); setError(''); }}>Close</button>
  </form>}
  </>;
}