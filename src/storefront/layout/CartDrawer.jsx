import React from 'react';
import { Link, useNavigate } from '@/lib/router-compat';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { resolveAssetUrl } from '@/api/client';
import { formatDA } from '../../utils/format';

export default function CartDrawer() {
  const { items, subtotal, drawerOpen, closeDrawer, updateQuantity, removeItem } = useCart();
  const { settings } = useStore();
  const navigate = useNavigate();

  if (!drawerOpen) return null;

  const threshold = Number(settings.freeDeliveryThreshold) || 0;
  const remainingForFree = Math.max(0, threshold - subtotal);
  const progressPct = threshold > 0 ? Math.min(100, (subtotal / threshold) * 100) : 100;

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        onClick={closeDrawer}
        className="absolute inset-0 bg-obsidian/55 backdrop-blur-[2px]"
        aria-label="Close shopping bag"
      />

      {/* Drawer panel */}
      <aside
        className="relative flex h-full w-full max-w-md flex-col bg-ivory shadow-editorial"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-gold-600" strokeWidth={1.75} />
            <h2 className="font-display text-2xl font-bold tracking-[0.08em] text-obsidian uppercase">
              Your Bag
            </h2>
            <span className="rounded-full bg-obsidian px-2 py-0.5 text-[11px] font-semibold text-gold-300 tabular-nums">
              {items.reduce((s, i) => s + i.quantity, 0)}
            </span>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 text-stone-600 transition hover:border-obsidian hover:text-obsidian"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free delivery progress */}
        {threshold > 0 && items.length > 0 && (
          <div className="border-b border-stone-200 bg-alabaster px-6 py-3">
            <div className="flex items-center gap-2 text-xs text-stone-700">
              <Truck className="h-3.5 w-3.5 text-gold-600" />
              {remainingForFree === 0 ? (
                <span className="font-semibold text-olive">
                  Complimentary delivery unlocked for your order!
                </span>
              ) : (
                <span>
                  Add <strong className="tabular-nums text-obsidian">{formatDA(remainingForFree)}</strong> more for free delivery
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
              <div
                className="h-full bg-gold-500 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-stone-200 bg-white">
                <ShoppingBag className="h-7 w-7 text-stone-400" strokeWidth={1.5} />
              </div>
              <p className="font-display text-xl font-semibold tracking-[0.06em] uppercase text-obsidian">
                Your bag is empty
              </p>
              <p className="mt-1.5 max-w-xs text-sm text-stone-500">
                Explore our newest outerwear, raw denim, and minimalist sets from Jijel.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/shop');
                }}
                className="mt-6 bg-obsidian px-7 py-3 text-xs font-semibold tracking-[0.16em] text-ivory uppercase transition hover:bg-gold-600"
              >
                Browse Collection
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-stone-200">
              {items.map((item) => (
                <li key={item.key} className="flex gap-4 py-4 first:pt-0">
                  <Link
                    to={`/product/${item.slug || item.productId}`}
                    onClick={closeDrawer}
                    className="h-24 w-20 shrink-0 overflow-hidden bg-stone-100"
                  >
                    <img
                      src={resolveAssetUrl(item.image)}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.slug || item.productId}`}
                          onClick={closeDrawer}
                          className="line-clamp-2 text-sm font-semibold text-obsidian hover:text-gold-600"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          className="shrink-0 p-1 text-stone-400 transition hover:text-oxblood"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {(item.selectedSize || item.selectedColor) && (
                        <p className="mt-1 text-xs text-stone-500">
                          {[item.selectedSize && `Size: ${item.selectedSize}`, item.selectedColor]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-stone-300 bg-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center text-stone-600 transition hover:bg-stone-100 hover:text-obsidian"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums text-obsidian">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          disabled={item.stock > 0 && item.quantity >= item.stock}
                          className="flex h-8 w-8 items-center justify-center text-stone-600 transition hover:bg-stone-100 hover:text-obsidian disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-bold tabular-nums text-obsidian">
                          {formatDA(item.unitPrice * item.quantity)}
                        </p>
                        {item.isOnSale && (
                          <p className="text-[11px] text-stone-400 line-through tabular-nums">
                            {formatDA(item.regularPrice * item.quantity)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="border-t border-stone-200 bg-white px-6 py-5 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-500">Subtotal</span>
              <span className="font-display text-2xl font-bold tabular-nums text-obsidian">
                {formatDA(subtotal)}
              </span>
            </div>
            <p className="text-xs text-stone-500">
              Delivery fees calculated at checkout based on your commune in Jijel.
            </p>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/checkout');
                }}
                className="flex w-full items-center justify-center gap-2 bg-obsidian py-3.5 text-xs font-semibold tracking-[0.16em] text-ivory uppercase transition hover:bg-gold-600"
              >
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    navigate('/cart');
                  }}
                  className="border border-stone-300 py-2.5 text-[11px] font-semibold tracking-[0.14em] text-obsidian uppercase transition hover:border-obsidian"
                >
                  View Full Bag
                </button>
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="border border-stone-300 py-2.5 text-[11px] font-semibold tracking-[0.14em] text-stone-600 uppercase transition hover:border-obsidian hover:text-obsidian"
                >
                  Keep Shopping
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
