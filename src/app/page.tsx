import type { Metadata } from 'next';
import Link from 'next/link';
import LatestBooksCarousel from './latest-books-carousel';
import CategoryGrid from './category-grid';
import { getActiveCategoriesForRequest, getLatestBannerBooksForRequest, getPublicSettingsForRequest } from '@/lib/supabase';

export const metadata: Metadata = {
  title: 'Vetrivel-EBook | Tamil and English digital books',
  description: 'Browse Tamil and English devotional, educational and inspiring digital books by category.',
};

export default async function Home() {
  const [books, categories, settings] = await Promise.all([getLatestBannerBooksForRequest(), getActiveCategoriesForRequest(), getPublicSettingsForRequest()]);
  return <main className="storefront-home">
    <LatestBooksCarousel books={books} defaultBanner={settings['store.default_banner_url'] || settings['store.hero_desktop_image']} defaultMobileBanner={settings['store.hero_mobile_image']}/>
    <section className="home-categories" id="browse-categories">
      <div className="home-category-heading"><div><span className="section-kicker">FIND YOUR NEXT READ</span><h2>Browse categories</h2><p lang="ta">வகைகளைத் தேர்வு செய்யுங்கள்</p></div><Link href="/categories" className="home-all-categories">All categories <span aria-hidden="true">→</span></Link></div>
      <CategoryGrid categories={categories}/>
    </section>
  </main>;
}
