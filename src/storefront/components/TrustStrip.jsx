import React from 'react';
import { Truck, ShieldCheck, Store, RefreshCw } from 'lucide-react';

const ITEMS = [
  {
    icon: Truck,
    title: 'Fast Jijel Delivery',
    desc: 'Home or pickup-point · 69 wilayas',
  },
  {
    icon: ShieldCheck,
    title: 'Cash on Delivery',
    desc: 'Inspect & pay upon arrival',
  },
  {
    icon: Store,
    title: '3 Boutiques in Jijel',
    desc: 'Centre Ville & En Face Ooredoo',
  },
  {
    icon: RefreshCw,
    title: 'Easy Size Exchange',
    desc: 'Swap in-store or via courier',
  },
];

export default function TrustStrip() {
  return (
    <section className="border-y border-stone-200 bg-alabaster">
      <div className="mx-auto grid max-w-7xl grid-cols-2 divide-stone-200 px-4 sm:px-6 lg:grid-cols-4 lg:divide-x lg:px-8">
        {ITEMS.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="flex items-center gap-3 px-2 py-5 sm:gap-3.5 sm:px-6 sm:py-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-gold-500/35 bg-white text-gold-600">
              <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold tracking-[0.06em] text-obsidian uppercase sm:text-[13px]">
                {title}
              </p>
              <p className="truncate text-[11px] text-stone-500 sm:text-xs">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
