'use client';

import { useEffect, useState } from 'react';
import { Bookmark } from 'lucide-react';

const KEY = 'vetrivel-saved-books';
export default function BookmarkButton({ productId, aliases=[productId] }: { productId: string; aliases?:string[] }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => { try { setSaved((JSON.parse(localStorage.getItem(KEY) || '[]') as string[]).some(id=>aliases.includes(id))); } catch { setSaved(false); } }, [productId,aliases.join()]);
  function toggle() {
    try {
      const ids = JSON.parse(localStorage.getItem(KEY) || '[]') as string[];
      const next = saved ? ids.filter(id => !aliases.includes(id)) : [...new Set([...ids, productId])];
      localStorage.setItem(KEY, JSON.stringify(next));
      setSaved(!saved);
      window.dispatchEvent(new Event('saved-books-updated'));
    } catch { /* Storage can be disabled; keep the page usable. */ }
  }
  return <button className={`bookmark-button${saved ? ' is-saved' : ''}`} type="button" onClick={toggle} aria-pressed={saved} aria-label={saved ? 'Remove from saved books' : 'Save this book'}><Bookmark size={18} fill={saved ? 'currentColor' : 'none'}/></button>;
}
