import React, { useState, useEffect } from 'react';
import { Link } from '@/lib/router-compat';
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Pause, Play } from 'lucide-react';
import { resolveAssetUrl } from '@/api/client';

const FALLBACK_SLIDES = [
  {
    eyebrow: 'AUTUMN / WINTER EDIT · JIJEL',
    title: 'TAILORED POWER. BUILT FOR PRESENCE.',
    subtitle:
      'Contemporary menswear curated directly from our flagship boutiques in Centre Ville and En Face Ooredoo, Jijel.',
    ctaLabel: 'Explore Collection',
    ctaLink: '/shop',
    image: '/uploads/seed/hero-outerwear.jpg',
    isActive: true,
  },
];

export default function HeroCarousel({ banners = [] }) {
  const activeSlides = banners.filter((b) => b && b.isActive !== false);
  const slides = activeSlides.length > 0 ? activeSlides : FALLBACK_SLIDES;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
  }, []);

  useEffect(() => {
    if (slides.length <= 1 || paused) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  const current = slides[index % slides.length];

  return (
    <section className="relative h-[78vh] min-h-[540px] max-h-[820px] w-full overflow-hidden bg-obsidian">
      {/* Slides */}
      {slides.map((slide, i) => (
        <div
          key={slide._id || i}
          className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
            i === index % slides.length ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <img
            src={resolveAssetUrl(slide.image)}
            alt={slide.title}
            loading={i === 0 ? 'eager' : 'lazy'}
            fetchPriority={i === 0 ? 'high' : 'auto'}
            className="h-full w-full object-cover object-[72%_25%] sm:object-center"
          />
          {/* Rich editorial left-to-right gradient scrim for crisp legibility */}
          <div className="absolute inset-0 bg-linear-to-t from-obsidian/90 via-obsidian/45 to-obsidian/15 sm:bg-linear-to-r sm:from-obsidian/88 sm:via-obsidian/48 sm:to-transparent" />
        </div>
      ))}

      {/* Content */}
      <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-16 sm:justify-center sm:px-8 sm:pb-0 lg:px-10">
        <div className="max-w-xl animate-fadeUp" key={index}>
          <div className="inline-flex items-center gap-2 border border-gold-400/40 bg-obsidian/55 px-3.5 py-1.5 backdrop-blur-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
            <span className="text-[10px] font-semibold tracking-[0.22em] text-gold-300 uppercase sm:text-[11px]">
              {current.eyebrow}
            </span>
          </div>

          <h1 className="mt-5 font-display text-[44px] font-bold leading-[0.98] tracking-[0.04em] text-ivory uppercase sm:text-6xl lg:text-[72px]">
            {current.title}
          </h1>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-200 sm:text-base">
            {current.subtitle}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <Link
              to={current.ctaLink || '/shop'}
              className="inline-flex items-center gap-2.5 bg-gold-500 px-7 py-3.5 text-xs font-bold tracking-[0.16em] text-obsidian uppercase shadow-gold transition hover:bg-gold-400"
            >
              {current.ctaLabel || 'Shop Collection'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/shop?sale=true"
              className="inline-flex items-center gap-2 border border-ivory/40 bg-obsidian/35 px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-ivory uppercase backdrop-blur-xs transition hover:border-gold-400 hover:text-gold-300"
            >
              Special Offers
            </Link>
          </div>

          <p className="mt-6 flex items-center gap-2 text-xs text-stone-300/90">
            <MapPin className="h-3.5 w-3.5 text-gold-400" />
            <span>Centre Ville (BNA) & En Face Ooredoo · Jijel, Algeria</span>
          </p>
        </div>
      </div>

      {/* Controls */}
      {slides.length > 1 && (
        <>
          <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-1.5 transition-all duration-300 ${
                  i === index % slides.length ? 'w-10 bg-gold-400' : 'w-3 bg-ivory/40 hover:bg-ivory/70'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            className="absolute bottom-4 left-4 z-20 inline-flex h-10 w-10 items-center justify-center border border-ivory/30 bg-obsidian/40 text-ivory backdrop-blur-xs transition hover:border-gold-400 hover:text-gold-300 sm:bottom-6 sm:left-6"
            aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <div className="absolute bottom-6 right-6 z-20 hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev - 1 + slides.length) % slides.length)}
              className="inline-flex h-10 w-10 items-center justify-center border border-ivory/30 bg-obsidian/40 text-ivory backdrop-blur-xs transition hover:border-gold-400 hover:text-gold-300"
              aria-label="Previous slide"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % slides.length)}
              className="inline-flex h-10 w-10 items-center justify-center border border-ivory/30 bg-obsidian/40 text-ivory backdrop-blur-xs transition hover:border-gold-400 hover:text-gold-300"
              aria-label="Next slide"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
