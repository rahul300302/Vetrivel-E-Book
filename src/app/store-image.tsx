'use client';

import Image from 'next/image';
import { useState } from 'react';
import { BookOpen } from 'lucide-react';

export function isOptimizableSupabaseUrl(src: string) {
  try {
    const imageHost = new URL(src).hostname;
    const projectHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : '';
    const url = new URL(src);
    return url.protocol === 'https:' && imageHost === projectHost && /^\/storage\/v1\/object\/public\/(covers|site-assets)\//.test(url.pathname);
  } catch {
    return false;
  }
}

export default function StoreImage({
  src,
  alt,
  sizes,
  className,
  priority = false,
  fit = 'cover',
  position = 'center',
  onError,
}: {
  src?: string | null;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  fit?: 'cover' | 'contain';
  position?: string;
  onError?: () => void;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return <span className={`store-image-fallback ${className || ''}`} aria-label={alt} role="img"><BookOpen size={24}/></span>;
  if (isOptimizableSupabaseUrl(src)) {
    return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} loading={priority ? undefined : 'lazy'} className={className} style={{ objectFit: fit, objectPosition: position }} onError={() => { setFailed(src); onError?.(); }}/>;
  }
  return <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} className={className} style={{ objectFit: fit, objectPosition: position }} onError={() => { setFailed(src); onError?.(); }}/>;
}
