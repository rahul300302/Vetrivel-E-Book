import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = { title: 'Terms of use' };

export default function TermsPage() {
  return <main className="legal-page">
    <Link href="/" className="back-link"><ArrowLeft size={17}/> Home</Link>
    <article><span className="section-kicker">VETRIVEL-EBOOK</span><h1>Terms of use</h1><p>This website offers digital books for personal use. Product details, availability and prices are shown on each book page and may be updated.</p><h2>Orders and payment</h2><p>Orders are initiated through WhatsApp. An order is confirmed after the store verifies payment and availability. Please check the order details with the store before paying.</p><h2>Digital products</h2><p>Eligible digital books are delivered through a private download link. Do not share download links or redistribute purchased files.</p><h2>Support</h2><p>Contact the store through the WhatsApp link on this website for order assistance.</p></article>
  </main>;
}
