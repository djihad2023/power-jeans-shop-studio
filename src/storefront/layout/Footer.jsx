import React from 'react';
import { Link } from '@/lib/router-compat';
import { Instagram, Facebook, MapPin, Phone, Mail, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { resolveAssetUrl } from '@/api/client';

export default function Footer() {
  const { settings, categories } = useStore();
  const year = new Date().getFullYear();

  return (
    <footer className="relative bg-obsidian text-stone-300">
      <div className="gold-hairline h-px w-full" />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-3.5">
              <div className="h-14 w-14 overflow-hidden rounded-full border border-gold-500/40 bg-black">
                <img
                  src={resolveAssetUrl(settings.logoUrl || '/images/power-logo.jpg')}
                  alt={`${settings.storeName} emblem`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="font-display text-3xl font-bold tracking-[0.12em] text-ivory uppercase leading-none">
                  {settings.storeName || 'Power Jeans'}
                </p>
                <p className="mt-1 font-serif text-sm italic text-gold-400">
                  {settings.tagline || 'Vente de vêtements pour homme'}
                </p>
              </div>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-stone-400">
              Three physical menswear destinations in the heart of Jijel, Algeria. Curated European silhouettes,
              signature denim, outerwear, and accessories delivered to your door across all 69 wilayas.
            </p>

            <div className="mt-6 flex items-center gap-3">
              <a
                href={settings.socialLinks?.instagram || 'https://www.instagram.com/power__jeans/'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-700 text-stone-200 transition hover:border-gold-400 hover:bg-gold-500/10 hover:text-gold-400"
                aria-label="Instagram"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href={settings.socialLinks?.facebook || '#'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-700 text-stone-200 transition hover:border-gold-400 hover:bg-gold-500/10 hover:text-gold-400"
                aria-label="Facebook"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href={settings.socialLinks?.maps || '#'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-700 px-3.5 py-2 text-[11px] font-semibold tracking-[0.12em] text-stone-200 uppercase transition hover:border-gold-400 hover:text-gold-400"
              >
                <MapPin className="h-3.5 w-3.5 text-gold-400" /> Directions
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-semibold tracking-[0.2em] text-gold-400 uppercase">
              Boutique
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/shop" className="text-stone-400 transition hover:text-ivory">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/shop?newArrival=true" className="text-stone-400 transition hover:text-ivory">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/shop?sale=true" className="text-stone-400 transition hover:text-ivory">
                  Special Offers
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-stone-400 transition hover:text-ivory">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-stone-400 transition hover:text-ivory">
                  Contact & Stores
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories Column */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-semibold tracking-[0.2em] text-gold-400 uppercase">
              Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat._id}>
                  <Link
                    to={`/shop?category=${cat.slug}`}
                    className="text-stone-400 transition hover:text-ivory"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Jijel Locations & Contact */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-semibold tracking-[0.2em] text-gold-400 uppercase">
              Jijel Boutiques
            </h3>
            <div className="mt-4 space-y-3.5 text-sm">
              {(settings.addresses || []).map((addr, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />
                  <div>
                    <p className="font-medium text-ivory">{addr.label}</p>
                    <p className="text-xs text-stone-400">{addr.street}</p>
                    <p className="text-[11px] text-stone-500">{addr.hours}</p>
                  </div>
                </div>
              ))}
              <div className="space-y-1.5 border-t border-stone-800 pt-3.5 text-xs">
                <a
                  href={`tel:${(settings.phone || '').replace(/[^\d+]/g, '')}`}
                  className="flex items-center gap-2 text-stone-300 hover:text-gold-400"
                >
                  <Phone className="h-3.5 w-3.5 text-gold-500" /> {settings.phone}
                </a>
                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-center gap-2 text-stone-300 hover:text-gold-400"
                >
                  <Mail className="h-3.5 w-3.5 text-gold-500" /> {settings.email}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-stone-800/80 pt-7 text-xs text-stone-500 sm:flex-row">
          <p>© {year} {settings.storeName || 'Power Jeans'} — Jijel, Algeria. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <span>Cash on Delivery · Paiement à la livraison</span>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1 text-stone-500 transition hover:text-gold-400"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Store Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
