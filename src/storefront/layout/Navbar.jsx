import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from '@/lib/router-compat';
import {
  ShoppingBag,
  Search,
  Menu,
  X,
  Instagram,
  MapPin,
  ChevronRight,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { resolveAssetUrl } from '@/api/client';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/#categories', label: 'Categories', isHash: true },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { totalCount, openDrawer } = useCart();
  const { settings } = useStore();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    if (trimmed) {
      navigate(`/shop?search=${encodeURIComponent(trimmed)}`);
      setQuery('');
    } else {
      navigate('/shop');
    }
  };

  const handleHashClick = (e, to) => {
    e.preventDefault();
    setMobileOpen(false);
    if (window.location.pathname === '/') {
      const el = document.getElementById('categories');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/#categories');
      setTimeout(() => {
        const el = document.getElementById('categories');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* Top announcement ticker */}
      <div className="bg-obsidian text-ivory">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-4 py-2 text-[11px] font-medium tracking-[0.14em] uppercase">
          <span className="hidden h-1.5 w-1.5 rounded-full bg-gold-400 sm:inline-block" />
          <p className="truncate text-center text-stone-200">
            {settings.announcementText || 'POWER #3 · Free delivery on orders over 15 000 DA · Livraison 69 Wilayas'}
          </p>
          <span className="hidden h-1.5 w-1.5 rounded-full bg-gold-400 sm:inline-block" />
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div
        className={`border-b transition-all duration-300 ${
          scrolled
            ? 'border-stone-200/90 bg-ivory/95 shadow-soft backdrop-blur-md'
            : 'border-stone-200/60 bg-ivory/90 backdrop-blur-xs'
        }`}
      >
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Mobile menu button */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center text-obsidian transition hover:text-gold-600"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* Store Logo & Wordmark */}
          <Link to="/" className="group flex items-center gap-2.5 sm:gap-3" onClick={() => setMobileOpen(false)}>
            <div className="h-10 w-10 overflow-hidden rounded-full border border-gold-500/40 bg-obsidian shadow-xs transition duration-300 group-hover:border-gold-400 sm:h-11 sm:w-11">
              <img
                src={resolveAssetUrl(settings.logoUrl || '/images/power-logo.jpg')}
                alt={`${settings.storeName} logo`}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display text-xl font-bold tracking-[0.12em] text-obsidian uppercase sm:text-2xl">
                {settings.storeName || 'Power Jeans'}
              </span>
              <span className="mt-0.5 font-serif text-[11px] italic tracking-[0.06em] text-gold-600 sm:text-xs">
                Jijel · Maison pour homme
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary">
            {NAV_LINKS.map((item) =>
              item.isHash ? (
                <a
                  key={item.label}
                  href={item.to}
                  onClick={(e) => handleHashClick(e, item.to)}
                  className="text-[12px] font-semibold tracking-[0.16em] text-stone-700 uppercase transition hover:text-gold-600"
                >
                  {item.label}
                </a>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative text-[12px] font-semibold tracking-[0.16em] uppercase transition ${
                      isActive
                        ? 'text-obsidian after:absolute after:-bottom-1.5 after:left-0 after:h-[1.5px] after:w-full after:bg-gold-500'
                        : 'text-stone-700 hover:text-gold-600'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center text-obsidian transition hover:text-gold-600"
              aria-label="Search products"
            >
              <Search className="h-[19px] w-[19px]" strokeWidth={1.75} />
            </button>

            <a
              href={settings.socialLinks?.instagram || 'https://www.instagram.com/power__jeans/'}
              target="_blank"
              rel="noreferrer"
              className="hidden h-10 w-10 items-center justify-center text-obsidian transition hover:text-gold-600 sm:inline-flex"
              aria-label="Follow Power Jeans on Instagram"
            >
              <Instagram className="h-[19px] w-[19px]" strokeWidth={1.75} />
            </a>

            <button
              type="button"
              onClick={openDrawer}
              className="relative inline-flex h-10 items-center gap-2 rounded-full border border-stone-200 bg-white px-3 text-obsidian transition hover:border-gold-500 hover:text-gold-600 sm:px-3.5"
              aria-label="Open shopping bag"
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} />
              <span className="hidden text-[11px] font-semibold tracking-[0.12em] uppercase sm:inline">
                Bag
              </span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-obsidian px-1.5 text-[10px] font-bold text-gold-300 tabular-nums">
                {totalCount}
              </span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-stone-200 bg-white px-4 py-3.5 shadow-soft sm:px-6">
            <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-2xl items-center gap-3">
              <Search className="h-4 w-4 shrink-0 text-stone-400" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search jackets, raw denim, sneakers, watches..."
                className="w-full border-0 bg-transparent text-sm text-obsidian placeholder:text-stone-400 focus:outline-hidden"
              />
              <button
                type="submit"
                className="shrink-0 bg-obsidian px-4 py-2 text-[11px] font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-600"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-stone-400 hover:text-obsidian"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-x-0 top-[102px] bottom-0 z-40 overflow-y-auto bg-ivory lg:hidden">
          <div className="flex min-h-full flex-col justify-between p-6">
            <div className="space-y-6">
              <form onSubmit={handleSearchSubmit} className="flex items-center border border-stone-300 bg-white px-3.5 py-2.5">
                <Search className="mr-2.5 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Power Jeans..."
                  className="w-full bg-transparent text-sm text-obsidian placeholder:text-stone-400 focus:outline-hidden"
                />
              </form>

              <nav className="divide-y divide-stone-200 border-y border-stone-200">
                {NAV_LINKS.map((item) =>
                  item.isHash ? (
                    <a
                      key={item.label}
                      href={item.to}
                      onClick={(e) => handleHashClick(e, item.to)}
                      className="flex items-center justify-between py-4 font-display text-2xl font-semibold tracking-[0.06em] text-obsidian uppercase"
                    >
                      {item.label}
                      <ChevronRight className="h-5 w-5 text-gold-500" />
                    </a>
                  ) : (
                    <NavLink
                      key={item.label}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between py-4 font-display text-2xl font-semibold tracking-[0.06em] uppercase ${
                          isActive ? 'text-gold-600' : 'text-obsidian'
                        }`
                      }
                    >
                      {item.label}
                      <ChevronRight className="h-5 w-5 text-gold-500" />
                    </NavLink>
                  )
                )}
              </nav>

              <div className="space-y-2 border border-gold-500/25 bg-alabaster p-4">
                <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-gold-700 uppercase">
                  <MapPin className="h-3.5 w-3.5" /> Visit Us in Jijel
                </p>
                {(settings.addresses || []).map((addr, idx) => (
                  <p key={idx} className="text-xs leading-relaxed text-stone-600">
                    <span className="font-semibold text-obsidian">{addr.label}:</span> {addr.street}
                  </p>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-4 pb-20">
              <a
                href={settings.socialLinks?.instagram || 'https://www.instagram.com/power__jeans/'}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 bg-obsidian py-3.5 text-xs font-semibold tracking-[0.16em] text-ivory uppercase"
              >
                <Instagram className="h-4 w-4 text-gold-400" /> Follow {settings.socialLinks?.instagramHandle || '@power__jeans'}
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
