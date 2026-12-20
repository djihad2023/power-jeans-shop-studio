import React from 'react';
import { Link, useNavigate } from '@/lib/router-compat';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, ArrowLeft } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { resolveAssetUrl } from '@/api/client';
import { formatDA } from '../../utils/format';

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { settings } = useStore();
  const navigate = useNavigate();

  const estimatedHome =
    settings.freeDeliveryThreshold > 0 && subtotal >= settings.freeDeliveryThreshold
      ? 0
      : Number(settings.deliveryFeeHome ?? 400);

  return (
    <div className="page-enter mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-600 uppercase">
            Shopping Bag
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold tracking-[0.04em] text-obsidian uppercase">
            Your Selection
          </h1>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-stone-500 underline-offset-4 hover:text-oxblood hover:underline"
          >
            Clear bag
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="my-16 border border-stone-200 bg-white px-6 py-20 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-stone-400" strokeWidth={1.5} />
          <h2 className="mt-4 font-display text-2xl font-bold uppercase text-obsidian">
            Your shopping bag is empty
          </h2>
          <p className="mt-1.5 text-sm text-stone-500">
            Browse our latest menswear arrivals and add pieces to your bag.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 bg-obsidian px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-ivory uppercase hover:bg-gold-600"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ul className="divide-y divide-stone-200 border-b border-stone-200 bg-white px-4 sm:px-6">
              {items.map((item) => (
                <li key={item.key} className="flex gap-4 py-6 sm:gap-6">
                  <Link
                    to={`/product/${item.slug || item.productId}`}
                    className="h-28 w-22 shrink-0 overflow-hidden bg-stone-100 sm:h-32 sm:w-24"
                  >
                    <img
                      src={resolveAssetUrl(item.image)}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link
                          to={`/product/${item.slug || item.productId}`}
                          className="text-sm font-bold text-obsidian hover:text-gold-600 sm:text-base"
                        >
                          {item.name}
                        </Link>
                        {(item.selectedSize || item.selectedColor) && (
                          <p className="mt-1 text-xs text-stone-500">
                            {[item.selectedSize && `Size: ${item.selectedSize}`, item.selectedColor]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-stone-500 tabular-nums">
                          Unit price: {formatDA(item.unitPrice)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="p-1.5 text-stone-400 transition hover:text-oxblood"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center border border-stone-300">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          className="flex h-9 w-9 items-center justify-center hover:bg-stone-100"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-10 text-center text-sm font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.stock > 0 && item.quantity >= item.stock}
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          className="flex h-9 w-9 items-center justify-center hover:bg-stone-100 disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="font-display text-2xl font-bold tabular-nums text-obsidian">
                        {formatDA(item.unitPrice * item.quantity)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <Link
              to="/shop"
              className="mt-5 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-stone-600 uppercase hover:text-obsidian"
            >
              <ArrowLeft className="h-4 w-4" /> Continue Shopping
            </Link>
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-32 border border-stone-200 bg-white p-6">
              <h2 className="font-display text-2xl font-bold tracking-[0.06em] text-obsidian uppercase">
                Order Summary
              </h2>
              <dl className="mt-5 space-y-3 border-b border-stone-200 pb-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-stone-600">Subtotal</dt>
                  <dd className="font-semibold tabular-nums text-obsidian">{formatDA(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone-600">Est. delivery (Jijel home)</dt>
                  <dd className="font-semibold tabular-nums text-obsidian">
                    {estimatedHome === 0 ? (
                      <span className="text-olive">Free</span>
                    ) : (
                      formatDA(estimatedHome)
                    )}
                  </dd>
                </div>
              </dl>
              <div className="mt-5 flex items-baseline justify-between">
                <span className="text-sm font-semibold uppercase tracking-[0.1em] text-obsidian">
                  Est. Total
                </span>
                <span className="font-display text-3xl font-bold tabular-nums text-obsidian">
                  {formatDA(subtotal + estimatedHome)}
                </span>
              </div>
              <p className="mt-2 text-xs text-stone-500">
                Final delivery fee adjusts when you choose your commune and delivery method at checkout.
              </p>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="mt-6 flex w-full items-center justify-center gap-2 bg-obsidian py-3.5 text-xs font-bold tracking-[0.16em] text-ivory uppercase transition hover:bg-gold-600"
              >
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
