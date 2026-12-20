import React from 'react';
import { Link } from '@/lib/router-compat';
import { ShoppingBag, Plus } from 'lucide-react';
import { resolveAssetUrl } from '@/api/client';
import { formatDA, getDiscountPercent, getEffectivePrice } from '../../utils/format';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

export default function ProductCard({ product }) {
  const { addItem, openDrawer } = useCart();
  const { showToast } = useToast();

  if (!product) return null;

  const primaryImg = resolveAssetUrl(product.images?.[0]);
  const secondaryImg = product.images?.[1] ? resolveAssetUrl(product.images[1]) : null;
  const discountPct = getDiscountPercent(product);
  const currentPrice = getEffectivePrice(product);
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= (product.lowStockThreshold ?? 5);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    const defaultSize = product.sizes?.[0] || '';
    const defaultColor = product.colors?.[0] || '';
    const added = addItem(product, 1, defaultSize, defaultColor);
    if (added) {
      showToast(`Added "${product.name}" to your bag`);
      openDrawer();
    }
  };

  return (
    <article className="group flex flex-col">
      <Link
        to={`/product/${product.slug || product._id}`}
        className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100"
      >
        {/* Primary Image */}
        <img
          src={primaryImg}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-cover object-center transition duration-700 ease-out group-hover:scale-[1.04] ${
            secondaryImg ? 'group-hover:opacity-0' : ''
          } ${isOutOfStock ? 'opacity-65 grayscale-[25%]' : ''}`}
        />

        {/* Secondary hover image */}
        {secondaryImg && (
          <img
            src={secondaryImg}
            alt={`${product.name} alternate view`}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-0 transition duration-700 ease-out group-hover:scale-[1.04] group-hover:opacity-100"
          />
        )}

        {/* Top Badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col gap-1.5 sm:left-3 sm:top-3">
          {isOutOfStock ? (
            <span className="bg-obsidian/90 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-ivory uppercase">
              Sold Out
            </span>
          ) : (
            <>
              {discountPct > 0 && (
                <span className="bg-oxblood px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-ivory uppercase">
                  −{discountPct}%
                </span>
              )}
              {product.isNewArrival && discountPct === 0 && (
                <span className="bg-obsidian/90 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-gold-300 uppercase">
                  New
                </span>
              )}
              {isLowStock && (
                <span className="border border-gold-400/50 bg-gold-50/95 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-gold-700 uppercase">
                  Only {product.stock} left
                </span>
              )}
            </>
          )}
        </div>

        {/* Desktop Quick Add Overlay */}
        {!isOutOfStock && (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="absolute inset-x-3 bottom-3 hidden items-center justify-center gap-2 bg-obsidian/95 py-2.5 text-[11px] font-semibold tracking-[0.16em] text-ivory uppercase opacity-0 backdrop-blur-xs transition-all duration-300 hover:bg-gold-600 group-hover:translate-y-0 group-hover:opacity-100 md:flex md:translate-y-2"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-gold-300" /> Quick Add
          </button>
        )}

        {/* Mobile quick add icon */}
        {!isOutOfStock && (
          <button
            type="button"
            onClick={handleQuickAdd}
            aria-label={`Quick add ${product.name}`}
            className="absolute bottom-2.5 right-2.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-obsidian/90 text-gold-300 shadow-md transition active:scale-95 md:hidden"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </Link>

      {/* Product Meta */}
      <div className="flex flex-1 flex-col pt-3.5">
        <p className="text-[10px] font-semibold tracking-[0.18em] text-stone-500 uppercase">
          {product.category?.name || 'Menswear'}
        </p>
        <Link
          to={`/product/${product.slug || product._id}`}
          className="mt-1 line-clamp-1 text-sm font-semibold text-obsidian transition hover:text-gold-600 sm:text-[15px]"
        >
          {product.name}
        </Link>

        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-sm font-bold tabular-nums text-obsidian sm:text-[15px]">
            {formatDA(currentPrice)}
          </span>
          {discountPct > 0 && (
            <span className="text-xs text-stone-400 line-through tabular-nums">
              {formatDA(product.price)}
            </span>
          )}
        </div>

        {/* Sizes preview */}
        {product.sizes?.length > 0 && (
          <p className="mt-1.5 truncate text-[11px] text-stone-400">
            Sizes: {product.sizes.join(' · ')}
          </p>
        )}
      </div>
    </article>
  );
}
