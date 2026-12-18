import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = { title: 'Privacy policy' };

export default function PrivacyPage() {
  return <main className="legal-page">
    <Link href="/" className="back-link"><ArrowLeft size={17}/> Home</Link>
    <article><span className="section-kicker">VETRIVEL-EBOOK</span><h1>Privacy policy</h1><p>We collect only the details needed to respond to digital-book orders and provide customer support, such as your name and WhatsApp number.</p><h2>How we use your information</h2><p>Order details are used to confirm your request, coordinate payment and deliver your digital book. We do not sell customer contact details.</p><h2>Payments and digital delivery</h2><p>Payment is confirmed through the contact method shown during ordering. Private download links are provided only for eligible orders.</p><h2>Questions</h2><p>Contact us using the WhatsApp link on this website if you have a privacy question or want help with an order.</p></article>
  </main>;
}
