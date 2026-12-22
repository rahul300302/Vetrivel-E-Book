import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = { title: 'Privacy policy' };

export default function PrivacyPage() {
  return <main className="legal-page">
    <Link href="/" className="back-link"><ArrowLeft size={17}/> Home</Link>
    <article><span className="section-kicker">VETRIVEL-EBOOK</span><h1>Privacy policy</h1><p>We collect the details needed to respond to digital-book orders and provide customer support, such as your name and WhatsApp number.</p><h2>How we use your information</h2><p>Order details are used to confirm your request, coordinate payment and deliver your digital book. We do not sell customer contact details.</p><h2>Payments and digital delivery</h2><p>Payment is confirmed through the contact method shown during ordering. Private download links are provided only for eligible orders.</p><h2>Optional sample enquiries</h2>
    <p>You can read without registering. If you request a reply, store administrators receive your name, email, title and language for that enquiry. We keep these requests separate from browsing activity. Contact us on WhatsApp to request deletion.</p>
    <h2>Optional analytics</h2>
    <p>With permission, we store random browser and visit IDs locally and count visits, visible page time, books viewed, sample loads and WhatsApp order handoffs. Reports include device, browser, traffic source and approximate city and country when available. These reports are for store administrators. No name or email is required.</p>
    <p>Change your choice below. Declining stops future tracking and clears analytics IDs. We remember your preference on this browser. Analytics and enquiry records older than 90 days are removed when the next analytics event or enquiry is recorded.</p>
    <h2>Questions</h2><p>Contact us using the WhatsApp link on this website if you have a privacy question or want help with an order.</p></article>
  </main>;
}
