import React from 'react';
import { Link } from '@/lib/router-compat';
import { MapPin, Instagram, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { resolveAssetUrl } from '@/api/client';

const STATS = [
  { value: '344K+', label: 'Instagram Community' },
  { value: '2,387+', label: 'Style Drops Shared' },
  { value: '3', label: 'Boutiques in Jijel' },
  { value: '69', label: 'Wilayas Delivered' },
];

export default function AboutPage() {
  const { settings } = useStore();

  return (
    <div className="page-enter bg-ivory">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden bg-obsidian text-ivory">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 border border-gold-500/40 px-3 py-1 text-[10px] font-semibold tracking-[0.22em] text-gold-300 uppercase">
              <img
                src={resolveAssetUrl(settings.logoUrl || '/images/power-logo.jpg')}
                alt="Power Jeans logo"
                className="h-4 w-4 rounded-full object-cover"
              />
              Our Story · Jijel, Algeria
            </div>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[0.98] tracking-[0.04em] uppercase sm:text-6xl">
              Redefining Menswear On Algeria&apos;s Coast
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-stone-300 sm:text-base">
              Born in the center of Jijel, <strong className="text-ivory">Power Jeans</strong> grew from a
              passion for crisp contemporary tailoring, standout denim, and effortless confidence into
              three physical boutiques and a verified community of over 344,000 men across Algeria.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 bg-gold-500 px-7 py-3.5 text-xs font-bold tracking-[0.16em] text-obsidian uppercase hover:bg-gold-400"
              >
                Explore Collection <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={settings.socialLinks?.instagram || 'https://www.instagram.com/power__jeans/'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 border border-ivory/30 px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-ivory uppercase hover:border-gold-400 hover:text-gold-300"
              >
                <Instagram className="h-4 w-4" /> @power__jeans
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-6">
            <img
              src={resolveAssetUrl('/images/store-facade.jpg')}
              alt="Power Jeans #3 Flagship Storefront in Jijel"
              className="aspect-[3/4] w-full border border-gold-500/20 object-cover"
            />
            <img
              src={resolveAssetUrl('/images/store-window.jpg')}
              alt="Power Jeans ornate gold mirror window display"
              className="mt-8 aspect-[3/4] w-full border border-gold-500/20 object-cover"
            />
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="border-b border-stone-200 bg-alabaster">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-stone-200 px-4 sm:px-6 lg:grid-cols-4 lg:divide-x lg:px-8">
          {STATS.map((s) => (
            <div key={s.label} className="px-4 py-8 text-center">
              <p className="font-display text-4xl font-bold text-obsidian tabular-nums sm:text-5xl">
                {s.value}
              </p>
              <p className="mt-1 text-xs font-semibold tracking-[0.14em] text-gold-700 uppercase">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interior Philosophy */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="boiserie-panel bg-white p-3">
              <img
                src={resolveAssetUrl('/images/store-interior.jpg')}
                alt="Inside Power Jeans Jijel showroom"
                className="aspect-[3/4] w-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7">
            <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] text-gold-600 uppercase">
              <span className="h-px w-6 bg-gold-500" /> The Boutique Experience
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-[0.04em] text-obsidian uppercase sm:text-4xl">
              From Our Molded Showroom Walls To Your Wardrobe
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-stone-600 sm:text-base">
              Every piece on our website comes from the exact curated rails inside our Jijel boutiques.
              We select clean silhouettes — suede bombers, heavyweight knit co-ords, Italian-cut denim,
              minimalist suede sneakers, and brushed steel timepieces — focused on fabric feel, sharp
              proportion, and lasting quality.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-obsidian">
              {[
                'Direct selection inspired by European smart-casual & luxury streetwear',
                'Honest sizing guidance and fast local courier exchange in Jijel',
                'Verified online presence with real-time stock from our physical stores',
                'Simple guest checkout with cash on delivery across Jijel & 69 wilayas',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Store Locations */}
      <section className="border-t border-stone-200 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-600 uppercase">
              Visit Us In Person
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold uppercase text-obsidian sm:text-4xl">
              Our Jijel Boutiques
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {(settings.addresses || []).map((addr, i) => (
              <div key={i} className="border border-stone-200 bg-ivory p-7">
                <p className="text-xs font-bold tracking-[0.18em] text-gold-600 uppercase">
                  Location 0{i + 1}
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold uppercase text-obsidian">
                  {addr.label}
                </h3>
                <p className="mt-3 flex items-start gap-2 text-sm text-stone-600">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                  <span>{addr.street}</span>
                </p>
                <p className="mt-2 flex items-center gap-2 text-sm text-stone-600">
                  <Clock className="h-4 w-4 shrink-0 text-gold-600" />
                  <span>{addr.hours}</span>
                </p>
                {addr.mapsUrl && (
                  <a
                    href={addr.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-flex items-center gap-1.5 border-b border-obsidian pb-1 text-xs font-semibold tracking-[0.14em] text-obsidian uppercase hover:border-gold-600 hover:text-gold-600"
                  >
                    Open in Google Maps <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
