'use client';

import { useEffect } from 'react';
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
  useEffect(()=>{
    const menu=document.querySelector<HTMLDetailsElement>('.mobile-menu');
    const links=document.querySelectorAll<HTMLAnchorElement>('.site-nav a,.mobile-nav a');
    function close() { if(menu)menu.open=false }
    function escape(e:KeyboardEvent) { if(e.key==='Escape' && menu?.open){close();menu.querySelector('summary')?.focus()} }
    links.forEach(link=>{
      const active = link.hash==='#browse-categories' ? pathname.startsWith('/categories') :
        !link.hash && link.origin===location.origin && (link.pathname===pathname || link.pathname==='/products' && pathname.startsWith('/products/'));
      if(active)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
      link.addEventListener('click',close);
    });
    document.addEventListener('keydown',escape);
    close();
    return ()=>{links.forEach(link=>link.removeEventListener('click',close));document.removeEventListener('keydown',escape)};
  },[pathname]);
  return <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
    {items.map(({ href, label, Icon }) => {
      const active = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
      return <Link key={href} href={href} className={active ? 'is-active' : ''} aria-current={active ? 'page' : undefined}><Icon size={22} strokeWidth={active ? 2.4 : 2}/><span>{label}</span></Link>;
    })}
    <a href={whatsappHref || '/products'} target={whatsappHref ? '_blank' : undefined} rel={whatsappHref ? 'noreferrer' : undefined} aria-label="Chat on WhatsApp"><MessageCircle size={22}/><span>WhatsApp</span></a>
  </nav>;
}
