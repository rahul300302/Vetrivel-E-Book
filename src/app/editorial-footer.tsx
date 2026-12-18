import Link from 'next/link';
import { ArrowUpRight, Facebook, Instagram, Youtube } from 'lucide-react';
import styles from './editorial-footer.module.css';

type FooterProps = {
  name: string;
  whatsappUrl?: string;
  instagram?: string;
  youtube?: string;
  facebook?: string;
};

export default function EditorialFooter({ name, whatsappUrl, instagram, youtube, facebook }: FooterProps) {
  const socials = [
    { label: 'Instagram', href: instagram, Icon: Instagram },
    { label: 'YouTube', href: youtube, Icon: Youtube },
    { label: 'Facebook', href: facebook, Icon: Facebook },
  ].filter(social => social.href);

  return <footer id="contact" className={styles.footer} lang="en">
    <div className={styles.inner}>
      <div className={styles.brand}>
        <GoldenBook />
        <p className={styles.name}>{name}</p>
        <p className={styles.tagline}>Read. Reflect. Grow.</p>
        {whatsappUrl && <a className={styles.support} href={whatsappUrl} target="_blank" rel="noreferrer">
          <WhatsAppIcon />
          Chat on WhatsApp
        </a>}
        {socials.length > 0 && <div className={styles.socials}>
          {socials.map(({ label, href, Icon }) => <a key={label} aria-label={label} href={href} target="_blank" rel="noreferrer"><Icon size={17} aria-hidden="true" /></a>)}
        </div>}
        <nav className={styles.legal} aria-label="Legal">
          <Link href="/terms">Terms &amp; Conditions <ArrowUpRight size={14} aria-hidden="true" /></Link>
          <span className={styles.divider} aria-hidden="true" />
          <Link href="/privacy">Privacy Policy <ArrowUpRight size={14} aria-hidden="true" /></Link>
        </nav>
      </div>
      <div className={styles.bottom}>
        <small>© {new Date().getFullYear()} {name}</small>
        <StackedBooks />
      </div>
    </div>
  </footer>;
}

function GoldenBook() {
  return <svg className={styles.openBook} width="80" height="48" viewBox="0 0 80 48" fill="none" aria-hidden="true" focusable="false">
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
      <path d="M40 37c-5-5-13-7-24-5V13c11-3 19-1 24 4 5-5 13-7 24-4v19c-11-2-19 0-24 5Zm0-20v20" />
      <path d="M16 17h-4v20c12-2 22 0 28 5 6-5 16-7 28-5V17h-4M21 19c5-1 10 0 14 2m-14 4c5-1 10 0 14 2m10-6c4-2 9-3 14-2m-14 8c4-2 9-3 14-2" />
      <path d="M40 2v5m-8-2 2 4m14-4-2 4M4 21H1m78 0h-3" />
    </g>
  </svg>;
}

function WhatsAppIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M20.8 11.7a8.8 8.8 0 0 1-13 7.7L3 21l1.5-4.7a8.8 8.8 0 1 1 16.3-4.6Z" />
    <path d="M9.1 7.8c-.4 0-1 .5-1 1.6 0 2.4 3.5 5.8 6 6 .8 0 1.6-.5 1.8-1.1l.1-.6-2.1-1.1-.8.9c-.2.2-.4.2-.7.1a6 6 0 0 1-2.4-2.2c-.2-.3-.2-.5 0-.7l.6-.8-.9-2.1h-.6Z" />
  </svg>;
}

function StackedBooks() {
  return <svg className={styles.stackedBooks} width="132" height="73" viewBox="0 0 132 73" fill="none" aria-hidden="true" focusable="false">
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.45">
      <path d="M12 53h92v14H12a7 7 0 0 1 0-14Zm5 4h87m-87 6h87m-86-5v4M26 40h86v13H26a6.5 6.5 0 0 1 0-13Zm2 4h84m-84 5h84M14 27h67v13H14a6.5 6.5 0 0 1 0-13Zm3 4h64m-64 5h64" />
      <path d="M88 38c6-14 16-24 31-30m-20 15c0-8 3-12 9-16 1 8-2 12-9 16Zm4-4c8-1 16 0 20-6-7-3-13 0-20 6ZM90 33c-2-6-1-12 3-16 4 6 1 12-3 16Zm4-5c8-2 14-1 19-5-6-4-12-1-19 5Z" />
    </g>
    <path d="M121 31v8m-4-4h8M112 4v5m-2.5-2.5h5" stroke="#C79A32" strokeLinecap="round" />
  </svg>;
}