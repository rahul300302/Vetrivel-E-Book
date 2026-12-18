import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, Check, Heart, ShieldCheck, Sparkles } from 'lucide-react';
import { getPublicSettings, getPublishedProducts } from '@/lib/supabase';

const formatPrice = (paise: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100);

export default async function Home() {
  const [products, settings] = await Promise.all([getPublishedProducts(), getPublicSettings()]);
  const heroProduct = products.find(product => product.featured && product.cover_url) ?? products.find(product => product.cover_url);
  const desktopHero = settings['store.hero_desktop_image'] || '';
  const mobileHero = settings['store.hero_mobile_image'] || desktopHero;
  const heroImage = desktopHero || heroProduct?.cover_url || mobileHero || '';
  const isBookCover = !desktopHero && !mobileHero && Boolean(heroProduct?.cover_url);

  return <main>
    <section className="hero">
      <div className="hero-inner">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={16}/> READ · REFLECT · GROW</div>
          <h1 lang="ta">கதைகளில் தொடங்கி, <em>அர்த்தத்தில் மலருங்கள்.</em></h1>
          <p className="hero-lede">Tamil eBooks for devotion, learning and everyday inspiration. Thoughtfully made for the moments that matter.</p>
          {heroProduct&&<p className="hero-feature-caption"><span>FEATURED EBOOK</span><b lang="ta">{heroProduct.tamil_title || heroProduct.title}</b><span>{heroProduct.title} · {formatPrice(heroProduct.price_paise)}</span></p>}
          <div className="hero-actions"><Link className="button button-primary" href="/products">Explore the collection <ArrowRight size={19}/></Link><a className="button hero-secondary" href="#about">Discover our story <ArrowUpRight size={18}/></a></div>
          <div className="trust-row"><span><ShieldCheck size={17}/> Secure, simple ordering</span><span><Check size={17}/> Instant digital delivery</span></div>
        </div>
        <div className={`hero-art ${isBookCover?'is-book-cover':''}`} aria-label="Featured book artwork">
          {heroImage?<picture className="hero-picture">{mobileHero&&<source media="(max-width: 760px)" srcSet={mobileHero}/>}<img src={heroImage} alt={isBookCover?heroProduct?.title||'Featured eBook cover':'Featured store banner'}/></picture>:<div className="hero-art-placeholder"><BookOpen size={90}/><span>Vetrivel-EBook</span></div>}
        </div>
      </div>
    </section>

    <section className="intro-strip" id="about"><div><span className="section-kicker">A SMALL, HEARTFELT LIBRARY</span><h2>Rooted in Tamil.<br/><em>Made for every day.</em></h2></div><p>From timeless devotional wisdom to practical guides, every title is selected to bring something meaningful to your screen—and your life.</p><Link href="/products" className="round-arrow" aria-label="Browse books"><ArrowUpRight/></Link></section>

    <section className="collection section-wrap"><div className="section-heading"><div><span className="section-kicker">THE COLLECTION</span><h2>Find your next <em>favourite.</em></h2></div><Link href="/products" className="text-link">View all books <ArrowRight size={16}/></Link></div>
      {products.length ? <div className="product-grid">{products.slice(0,4).map(product=><Link href={`/products/${product.slug}`} className="product-card" key={product.id}><div className="product-cover">{product.cover_url?<img src={product.cover_url} alt={product.title}/>:<div className="listing-cover"><small>வெற்றிவேல் மின்னூலகம்</small><b lang="ta">{product.tamil_title||product.title}</b><span>தமிழ் மின்னூல்</span></div>}<span className="format-pill">PDF · {product.language}</span><span className="heart"><Heart size={18}/></span></div><div className="product-info"><span className="product-category">{product.category_name??'Digital book'}</span><h3 lang="ta">{product.tamil_title||product.title}</h3><p>{product.title}</p><div className="price-row"><b>{formatPrice(product.price_paise)}</b>{product.compare_at_paise&&<del>{formatPrice(product.compare_at_paise)}</del>}<span>View book <ArrowUpRight size={15}/></span></div></div></Link>)}</div> : <div className="empty-products"><BookOpen/><h3>A new chapter is on its way.</h3><p>Our first books are being prepared. Please check back soon.</p></div>}
    </section>

    <section className="promise"><div className="promise-inner"><span className="section-kicker">A BETTER WAY TO READ</span><h2>Good books.<br/><em>Good energy.</em></h2><div className="promise-grid"><div><span>01</span><b>Handpicked with care</b><p>Thoughtful titles selected for Tamil readers and families.</p></div><div><span>02</span><b>Easy to get started</b><p>Choose a book, share your details, and confirm via WhatsApp.</p></div><div><span>03</span><b>Read wherever you are</b><p>Your digital book, ready for phone, tablet or computer.</p></div></div><Link className="button button-light" href="/products">Find a book <ArrowRight size={18}/></Link></div><div className="promise-mark" aria-hidden="true">✳</div></section>

    <section className="how section-wrap"><span className="section-kicker">THREE SIMPLE STEPS</span><h2>Your next read is <em>closer than you think.</em></h2><div className="steps"><div><span>1</span><h3>Choose a book</h3><p>Browse the collection and find the one that speaks to you.</p></div><div><span>2</span><h3>Share your details</h3><p>Just your name and WhatsApp number. No account needed.</p></div><div><span>3</span><h3>Confirm on WhatsApp</h3><p>Review your order with us and receive your eBook securely.</p></div></div></section>
  </main>;
}
