'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark, House, LayoutGrid, MessageCircle } from 'lucide-react';

const items = [
  { href: '/', label: 'Home', Icon: House },
  { href: '/categories', label: 'Categories', Icon: LayoutGrid },
  { href: '/wishlist', label: 'Saved', Icon: Bookmark },
];

export default function MobileBottomNavigation({ whatsappHref }: { whatsappHref?: string }) {
  const pathname = usePathname();
  return <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
    {items.map(({ href, label, Icon }) => {
      const active = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
      return <Link key={href} href={href} className={active ? 'is-active' : ''} aria-current={active ? 'page' : undefined}><Icon size={22} strokeWidth={active ? 2.4 : 2}/><span>{label}</span></Link>;
    })}
    <a href={whatsappHref || '/products'} target={whatsappHref ? '_blank' : undefined} rel={whatsappHref ? 'noreferrer' : undefined} aria-label="Chat on WhatsApp"><MessageCircle size={22}/><span>WhatsApp</span></a>
  </nav>;
}
