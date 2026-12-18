'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageCircle, LoaderCircle } from 'lucide-react';
import { normalizeIndianWhatsApp } from '@/lib/format';

export default function OrderForm({ productId }: { productId: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [handoff, setHandoff] = useState('');
  const submitting = useRef(false);
  const attempt = useRef<{ details: string; id: string } | null>(null);

  useEffect(() => {
    const syncHash = () => { if (window.location.hash === '#order') setOpen(true); };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError('');
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name')).trim();
    const phone = normalizeIndianWhatsApp(String(fields.get('phone')));
    if (!phone) {
      setError('Enter a valid 10-digit Indian WhatsApp number.');
      return;
    }
    const details = JSON.stringify({ productId, name, phone });
    if (attempt.current?.details !== details) attempt.current = { details, id: crypto.randomUUID() };
    submitting.current = true;
    setBusy(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, name, phone, requestId: attempt.current.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not start your order.');
      setHandoff(data.whatsappUrl);
      window.location.assign(data.whatsappUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (!open) return <button className="button button-whatsapp" onClick={() => setOpen(true)}><MessageCircle size={18}/> Order on WhatsApp</button>;

  return <form className="order-form" onSubmit={submit}>
    <label>Your name<input name="name" required minLength={2} maxLength={80} autoComplete="name" placeholder="Name" readOnly={busy || !!handoff}/></label>
    <label>WhatsApp number<input name="phone" type="tel" required maxLength={20} autoComplete="tel" placeholder="+91 98765 43210" readOnly={busy || !!handoff}/></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    {handoff ? <a className="button button-whatsapp" href={handoff}><MessageCircle size={18}/> Continue to WhatsApp</a> :
      <button className="button button-whatsapp" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17}/> : <MessageCircle size={18}/>} {busy ? 'Preparing order…' : 'Continue to WhatsApp'}</button>}
    <button type="button" className="cancel-order" disabled={busy} onClick={() => { setOpen(false); setHandoff(''); setError(''); }}>Close</button>
  </form>;
}