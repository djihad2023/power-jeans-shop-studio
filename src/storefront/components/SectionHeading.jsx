import React from 'react';
import { Link } from '@/lib/router-compat';
import { ArrowRight } from 'lucide-react';

export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  actionLabel,
  actionTo,
  align = 'between',
}) {
  if (align === 'center') {
    return (
      <div className="mx-auto max-w-2xl text-center">
        {eyebrow && (
          <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.24em] text-gold-600 uppercase">
            <span className="h-px w-6 bg-gold-500/60" />
            {eyebrow}
            <span className="h-px w-6 bg-gold-500/60" />
          </p>
        )}
        <h2 className="mt-2.5 font-display text-3xl font-bold tracking-[0.05em] text-obsidian uppercase sm:text-4xl lg:text-[42px]">
          {title}
        </h2>
        {subtitle && <p className="mt-2.5 text-sm text-stone-600 sm:text-base">{subtitle}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.24em] text-gold-600 uppercase">
            <span className="h-px w-6 bg-gold-500" />
            {eyebrow}
          </p>
        )}
        <h2 className="mt-2 font-display text-3xl font-bold tracking-[0.05em] text-obsidian uppercase sm:text-4xl">
          {title}
        </h2>
        {subtitle && <p className="mt-1.5 max-w-lg text-sm text-stone-600">{subtitle}</p>}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="group inline-flex shrink-0 items-center gap-2 border-b border-obsidian pb-1 text-xs font-semibold tracking-[0.16em] text-obsidian uppercase transition hover:border-gold-600 hover:text-gold-600"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
