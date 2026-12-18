'use client';

import { useState } from 'react';
import { Boxes } from 'lucide-react';
import StoreImage from '@/app/store-image';

export default function CategoryArt({ src, label }: { src: string | null; label: string }) {
  const [broken, setBroken] = useState(false);
  return <span className="category-detail-art">{src && !broken ? <StoreImage src={src} alt={`${label} category`} sizes="104px" onError={() => setBroken(true)}/> : <span className="category-card-fallback"><Boxes size={34}/></span>}</span>;
}
