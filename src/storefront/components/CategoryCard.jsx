import React from 'react';
import { Link } from '@/lib/router-compat';
import { ArrowUpRight } from 'lucide-react';
import { resolveAssetUrl } from '@/api/client';

export default function CategoryCard({ category }) {
  return (
    <Link
      to={`/shop?category=${category.slug}`}
      className="group relative aspect-[3/4] overflow-hidden bg-stone-900"
    >
      <img
        src={resolveAssetUrl(category.image)}
        alt={category.name}
        loading="lazy"
        className="h-full w-full object-cover object-center transition duration-700 ease-out group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-linear-to-t from-obsidian/90 via-obsidian/25 to-transparent transition duration-500 group-hover:from-obsidian/95" />

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 sm:p-5">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.2em] text-gold-300 uppercase">
            {category.productCount ?? 0} {category.productCount === 1 ? 'Piece' : 'Pieces'}
          </p>
          <h3 className="mt-1 font-display text-xl font-bold tracking-[0.06em] text-ivory uppercase sm:text-2xl">
            {category.name}
          </h3>
        </div>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ivory/30 bg-obsidian/40 text-ivory backdrop-blur-xs transition duration-300 group-hover:border-gold-400 group-hover:bg-gold-500 group-hover:text-obsidian">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
