import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, Instagram, Youtube, Menu, Facebook, MessageCircle, Search } from 'lucide-react';
import MobileBottomNavigation from './mobile-bottom-navigation';
import { getPublicSettingsForRequest } from '@/lib/supabase';
import { normalizeIndianWhatsApp } from '@/lib/format';
import './globals.css';
import './responsive.css';

export const metadata: Metadata = {
  title: { default: 'Vetrivel-EBook | Tamil books for a life of meaning', template: '%s | Vetrivel-EBook' },
  description: 'Explore thoughtful Tamil devotional, educational and practical eBooks. Preview a book and order directly through WhatsApp.',
  openGraph: { title: 'Vetrivel-EBook', description: 'Knowledge and spirituality at your fingertips.', type: 'website' },
};

function Social({href,label,children}:{href?:string;label:string;children:React.ReactNode}){return href?<a aria-label={label} href={href} target="_blank" rel="noreferrer">{children}</a>:null;}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings=await getPublicSettingsForRequest();
  const name=settings['store.name']||'Vetrivel-EBook';
  const tamilName=settings['store.tamil_name']||'வெற்றிவேல் மின்னூலகம்';
  const announcement=settings.announcement_enabled==='true'?settings.announcement_text:'';
  const whatsapp=settings['store.whatsapp']||settings.whatsapp_number||'';
  const whatsappDigits=whatsapp.replace(/\D/g,'');
  const whatsappInternational=whatsappDigits.length===10?`91${whatsappDigits}`:whatsappDigits.startsWith('0')&&whatsappDigits.length===11?`91${whatsappDigits.slice(1)}`:whatsappDigits;
  const whatsappUrl=whatsappInternational?`https://wa.me/${whatsappInternational}`:undefined;
  const logo=settings['store.logo_url'];
  return <html lang="ta" data-scroll-behavior="smooth"><head><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/></head><body>
    {announcement&&<div className="announcement"><Link href={settings.announcement_link||'/products'} prefetch={false}>{announcement}</Link></div>}
    <header className="site-header">
      <Link href="/" className="brand-lockup" aria-label={`${tamilName} ${name}`}><span className="brand-icon">{logo?<img className="store-logo" src={logo} alt=""/>:<span className="brand-mark"><BookOpen size={25}/></span>}</span><span className="brand-copy"><span className="brand-tamil" lang="ta">{tamilName}</span><span className="brand-english">{name}</span></span></Link>
      <nav className="site-nav" aria-label="Main navigation"><Link href="/">Home</Link><Link href="/#browse-categories">Categories</Link><Link href="/products">All books</Link><Link href="/offers">Offers</Link><Link href="/wishlist">Wishlist</Link>{whatsappUrl&&<a href={whatsappUrl} target="_blank" rel="noreferrer">WhatsApp</a>}<Link href="/products#search" aria-label="Search books"><Search size={17}/></Link></nav>
      <div className="header-tools"><Link className="header-cta" href="/products">Explore books <span>→</span></Link>
      <details className="mobile-menu"><summary aria-label="Open navigation menu"><Menu size={21}/></summary><nav className="mobile-nav" aria-label="Mobile navigation"><Link href="/">Home</Link><Link href="/#browse-categories">Categories</Link><Link href="/products">All books</Link><Link href="/offers">Offers</Link><Link href="/wishlist">Saved books</Link>{whatsappUrl&&<a href={whatsappUrl} target="_blank" rel="noreferrer">Chat on WhatsApp</a>}<Link href="/products#search">Search books</Link></nav></details></div>
    </header>
    {children}
    <MobileBottomNavigation whatsappHref={whatsappUrl}/>
    <footer id="contact"><div className="footer-inner"><div className="footer-top"><div className="brand footer-brand">{logo?<img className="store-logo" src={logo} alt=""/>:<span className="brand-mark"><BookOpen size={24}/><i>◆</i></span>}<span><b>{tamilName}</b><small>{name}</small></span></div><p>{settings['store.bio']||'அறிவும் ஆன்மிகமும் உங்கள் கைகளில்.'}<br/>Knowledge and spirituality at your fingertips.</p><div className="socials"><Social label="Instagram" href={settings['store.instagram']}><Instagram/></Social><Social label="YouTube" href={settings['store.youtube']}><Youtube/></Social><Social label="Facebook" href={settings['store.facebook']}><Facebook/></Social><Social label="WhatsApp" href={whatsappUrl}><MessageCircle/></Social></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} {name}</span><span>Made with care for Tamil readers</span><div><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div></div></div></footer>
  </body></html>
}
