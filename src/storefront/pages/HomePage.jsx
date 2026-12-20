import React, { useEffect, useState } from 'react';
import { Link } from '@/lib/router-compat';
import { ArrowRight, Instagram, CheckCircle2, MapPin, Sparkles } from 'lucide-react';
import { api, resolveAssetUrl } from '@/api/client';
import { useStore } from '../../context/StoreContext';
import HeroCarousel from '../components/HeroCarousel';
import TrustStrip from '../components/TrustStrip';
import SectionHeading from '../components/SectionHeading';
import CategoryCard from '../components/CategoryCard';
import ProductCard from '../components/ProductCard';

function ProductSkeletonGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[3/4] w-full bg-stone-200/70" />
          <div className="mt-3 h-2.5 w-1/3 bg-stone-200" />
          <div className="mt-2 h-4 w-3/4 bg-stone-200" />
          <div className="mt-2 h-3.5 w-1/2 bg-stone-200" />
        </div>
      ))}
    </div>
  );
}

const INSTAGRAM_GALLERY = [
  { src: '/images/store-facade.jpg', alt: 'POWER #3 Boutique exterior in Jijel', tag: 'POWER #3' },
  { src: '/uploads/seed/look-burgundy-model.jpg', alt: 'Burgundy suede bomber lookbook', tag: 'LOOKBOOK' },
  { src: '/images/store-window.jpg', alt: 'Boutique baroque gold mirror window display', tag: 'SHOWROOM' },
  { src: '/uploads/seed/look-cream-model.jpg', alt: 'Ivory monochrome knit zip co-ord', tag: 'NEW DROP' },
  { src: '/images/store-interior.jpg', alt: 'Power Jeans denim and outerwear racks', tag: 'IN STORE' },
  { src: '/uploads/seed/prod-gold-chrono.jpg', alt: 'Brushed gold chronograph watch', tag: 'ACCESSORIES' },
];

export default function HomePage() {
  const { settings, categories } = useStore();
  const [featured, setFeatured] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [popular, setPopular] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadSections() {
      try {
        setLoading(true);
        const [featRes, newRes, popRes, saleRes] = await Promise.all([
          api.getProducts({ featured: 'true', limit: 4 }),
          api.getProducts({ newArrival: 'true', sort: 'newest', limit: 4 }),
          api.getProducts({ popular: 'true', sort: 'popular', limit: 4 }),
          api.getProducts({ sale: 'true', limit: 4 }),
        ]);
        if (!active) return;
        setFeatured(featRes.data || []);
        setNewArrivals(newRes.data || []);
        setPopular(popRes.data || []);
        setOffers(saleRes.data || []);
      } catch {
        // sections degrade cleanly to empty state if backend unreachable
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSections();
    return () => {
      active = false;
    };
  }, []);

  const promo = settings.promoBanner;

  return (
    <div className="page-enter">
      {/* 1. Hero Campaign Carousel */}
      <HeroCarousel banners={settings.heroBanners} />

      {/* 2. Value / Trust Strip */}
      <TrustStrip />

      {/* 3. Product Categories */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <SectionHeading
          eyebrow="Curated Departments"
          title="Shop By Category"
          subtitle="Structured silhouettes, raw denim, monochrome sets, and refined finishing touches."
          actionLabel="View All Products"
          actionTo="/shop"
        />

        <div className="mt-10 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-6">
          {categories.slice(0, 6).map((cat) => (
            <CategoryCard key={cat._id} category={cat} />
          ))}
        </div>
      </section>

      {/* 4. Featured Products */}
      <section className="border-t border-stone-200/80 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Editor's Selection"
            title="Featured Pieces"
            subtitle="Standout garments showcased across our Jijel boutiques this season."
            actionLabel="Explore Full Catalog"
            actionTo="/shop"
          />

          <div className="mt-10">
            {loading ? (
              <ProductSkeletonGrid count={4} />
            ) : featured.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {featured.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-stone-500">
                No featured products available yet.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 5. Full-Width Promotional Banner */}
      {promo?.isActive !== false && (
        <section className="relative overflow-hidden bg-obsidian">
          <div className="mx-auto grid max-w-7xl lg:grid-cols-12">
            <div className="relative z-10 flex flex-col justify-center px-5 py-16 sm:px-8 lg:col-span-6 lg:py-24 lg:pr-12">
              <p className="inline-flex w-fit items-center gap-2 border border-gold-500/40 px-3 py-1 text-[10px] font-semibold tracking-[0.22em] text-gold-300 uppercase">
                <Sparkles className="h-3 w-3" /> {promo?.eyebrow || 'SEASONAL ARCHIVE'}
              </p>
              <h2 className="mt-5 font-display text-4xl font-bold leading-[1.02] tracking-[0.04em] text-ivory uppercase sm:text-5xl">
                {promo?.title || 'Signature Outerwear & Denim — Up to 25% Off'}
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-300 sm:text-base">
                {promo?.subtitle ||
                  'Limited archive editions from our Instagram drops available for direct cash-on-delivery checkout.'}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={promo?.ctaLink || '/shop?sale=true'}
                  className="inline-flex items-center gap-2 bg-gold-500 px-7 py-3.5 text-xs font-bold tracking-[0.16em] text-obsidian uppercase transition hover:bg-gold-400"
                >
                  {promo?.ctaLabel || 'View Special Offers'} <ArrowRight className="h-4 w-4" />
                </Link>
                <span className="text-xs text-stone-400">Cash on delivery · No account required</span>
              </div>
            </div>
            <div className="relative min-h-[280px] lg:col-span-6 lg:min-h-[420px]">
              <img
                src={resolveAssetUrl(promo?.image || '/uploads/seed/promo-banner.jpg')}
                alt={promo?.title || 'Special seasonal offers'}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-linear-to-t from-obsidian via-transparent to-transparent lg:bg-linear-to-r lg:from-obsidian lg:via-obsidian/20 lg:to-transparent" />
            </div>
          </div>
        </section>
      )}

      {/* 6. New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <SectionHeading
          eyebrow="Just Landed"
          title="New Arrivals"
          subtitle="Fresh drops added directly from our Instagram stories and Jijel store racks."
          actionLabel="Shop New In"
          actionTo="/shop?newArrival=true"
        />

        <div className="mt-10">
          {loading ? (
            <ProductSkeletonGrid count={4} />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {newArrivals.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7. Special Offers & Discounts */}
      {!loading && offers.length > 0 && (
        <section className="border-y border-gold-500/20 bg-alabaster py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Limited Pricing"
              title="Special Offers & Discounts"
              subtitle="Save on select signature jackets, denim washes, and brushed steel timepieces."
              actionLabel="All Discounted Items"
              actionTo="/shop?sale=true"
            />

            <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {offers.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Popular Products */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <SectionHeading
          eyebrow="Client Favorites"
          title="Most Popular"
          subtitle="Our top-selling silhouettes worn across Jijel and ordered nationwide."
          actionLabel="Sort By Popular"
          actionTo="/shop?sort=popular"
        />

        <div className="mt-10">
          {loading ? (
            <ProductSkeletonGrid count={4} />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {popular.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9. Official Instagram & Real Jijel Boutiques Section */}
      <section className="border-t border-stone-200 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-3 rounded-full border border-stone-200 bg-ivory px-4 py-2">
              <img
                src={resolveAssetUrl(settings.logoUrl || '/images/power-logo.jpg')}
                alt="Power Jeans logo"
                className="h-7 w-7 rounded-full object-cover"
              />
              <span className="text-xs font-bold tracking-[0.06em] text-obsidian">
                {settings.socialLinks?.instagramHandle || '@power__jeans'}
              </span>
              <CheckCircle2 className="h-4 w-4 text-sky-500" aria-label="Verified Instagram" />
              <span className="text-xs text-stone-500">344K followers</span>
            </div>

            <h2 className="mt-5 font-display text-3xl font-bold tracking-[0.05em] text-obsidian uppercase sm:text-4xl">
              As Seen On Instagram & In Jijel
            </h2>
            <p className="mt-2 max-w-lg text-sm text-stone-600">
              Follow daily outfit reels, restock alerts, and new boutique arrivals directly from our{' '}
              <strong className="text-obsidian">Centre Ville (BNA)</strong> and{' '}
              <strong className="text-obsidian">En Face Ooredoo</strong> stores.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {INSTAGRAM_GALLERY.map((item, idx) => (
              <a
                key={idx}
                href={settings.socialLinks?.instagram || 'https://www.instagram.com/power__jeans/'}
                target="_blank"
                rel="noreferrer"
                className="group relative aspect-[3/4] overflow-hidden bg-stone-100"
              >
                <img
                  src={resolveAssetUrl(item.src)}
                  alt={item.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-obsidian/0 transition duration-300 group-hover:bg-obsidian/45">
                  <Instagram className="h-6 w-6 text-ivory opacity-0 transition duration-300 group-hover:opacity-100" />
                  <span className="mt-2 text-[10px] font-bold tracking-[0.2em] text-gold-300 uppercase opacity-0 transition duration-300 group-hover:opacity-100">
                    {item.tag}
                  </span>
                </div>
              </a>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a
              href={settings.socialLinks?.instagram || 'https://www.instagram.com/power__jeans/'}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 bg-obsidian px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-ivory uppercase transition hover:bg-gold-600"
            >
              <Instagram className="h-4 w-4 text-gold-400" /> Follow {settings.socialLinks?.instagramHandle || '@power__jeans'}
            </a>
            <Link
              to="/about"
              className="inline-flex items-center gap-2 border border-stone-300 px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-obsidian uppercase transition hover:border-obsidian"
            >
              <MapPin className="h-4 w-4 text-gold-600" /> Visit Our 3 Jijel Stores
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
