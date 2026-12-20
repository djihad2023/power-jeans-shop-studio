import React, { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from '@/lib/router-compat';
import { CheckCircle2, Copy, Phone, MapPin, Package, ArrowRight } from 'lucide-react';
import { api, resolveAssetUrl } from '@/api/client';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { formatDA, formatDateTime } from '../../utils/format';

export default function OrderConfirmationPage() {
  const { orderRef } = useParams();
  const location = useLocation();
  const { settings } = useStore();
  const { showToast } = useToast();

  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (order?.orderRef === orderRef) return;
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const res = await api.trackOrder(orderRef);
        if (active) setOrder(res.data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [orderRef, order]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(orderRef);
    showToast('Order reference copied!');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center text-sm text-stone-500">
        Loading your order confirmation…
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-obsidian">
          Order Not Found
        </h1>
        <p className="mt-2 text-sm text-stone-600">{error || 'Unable to locate this order reference.'}</p>
        <Link
          to="/shop"
          className="mt-6 inline-block bg-obsidian px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-ivory uppercase"
        >
          Back to Store
        </Link>
      </div>
    );
  }

  return (
    <div className="page-enter bg-ivory py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="border border-gold-500/30 bg-white p-6 text-center shadow-soft sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-olive/10 text-olive">
            <CheckCircle2 className="h-9 w-9" strokeWidth={1.75} />
          </div>

          <p className="mt-5 text-[11px] font-semibold tracking-[0.22em] text-gold-600 uppercase">
            Merci · Order Received
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-[0.04em] text-obsidian uppercase sm:text-5xl">
            Your Order Is Confirmed
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-stone-600">
            Thank you, <strong className="text-obsidian">{order.customer.fullName}</strong>. Your order has
            been successfully submitted and saved. Our Jijel team will call you shortly to confirm delivery.
          </p>

          {/* Reference Box */}
          <div className="mx-auto mt-7 flex max-w-sm items-center justify-between border border-stone-200 bg-alabaster px-5 py-3.5">
            <div className="text-left">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-stone-500 uppercase">
                Order Reference
              </p>
              <p className="font-display text-2xl font-bold tracking-[0.08em] text-obsidian tabular-nums">
                {order.orderRef}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-obsidian transition hover:border-gold-500"
            >
              <Copy className="h-3.5 w-3.5" /> Copy
            </button>
          </div>
        </div>

        {/* Details Card */}
        <div className="mt-6 grid gap-6 border border-stone-200 bg-white p-6 sm:grid-cols-2 sm:p-8">
          <div>
            <h2 className="flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-gold-700 uppercase">
              <MapPin className="h-3.5 w-3.5" /> Delivery Details
            </h2>
            <p className="mt-3 text-sm font-semibold text-obsidian">{order.customer.fullName}</p>
            <p className="mt-1 text-sm text-stone-600">{order.customer.phone}</p>
            <p className="mt-1 text-sm text-stone-600">{order.customer.address}</p>
            <p className="mt-0.5 text-sm text-stone-600">
              {order.customer.commune}, {order.customer.wilaya}
            </p>
            <p className="mt-2 inline-block bg-alabaster px-2.5 py-1 text-xs font-semibold text-obsidian">
              {order.customer.deliveryMethod === 'office'
                ? 'Office / Pickup-Point Delivery'
                : 'Home Delivery'}
            </p>
            {order.customer.notes && (
              <p className="mt-2 text-xs italic text-stone-500">&ldquo;{order.customer.notes}&rdquo;</p>
            )}
          </div>

          <div>
            <h2 className="flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-gold-700 uppercase">
              <Package className="h-3.5 w-3.5" /> Order Status
            </h2>
            <p className="mt-3 text-sm font-bold text-obsidian">{order.status}</p>
            <p className="mt-1 text-xs text-stone-500">Submitted {formatDateTime(order.createdAt)}</p>
            <p className="mt-3 text-xs text-stone-600">
              Payment method: <strong className="text-obsidian">Cash on Delivery</strong>
            </p>
            <a
              href={`tel:${(settings.phone || '').replace(/[^\d+]/g, '')}`}
              className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-gold-700 hover:underline"
            >
              <Phone className="h-3.5 w-3.5" /> Questions? Call {settings.phone}
            </a>
          </div>
        </div>

        {/* Ordered Items */}
        <div className="mt-6 border border-stone-200 bg-white p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold tracking-[0.06em] text-obsidian uppercase">
            Items Ordered
          </h2>
          <ul className="mt-4 divide-y divide-stone-200">
            {order.items.map((item, idx) => (
              <li key={idx} className="flex items-center gap-4 py-3.5">
                <img
                  src={resolveAssetUrl(item.image)}
                  alt={item.name}
                  className="h-16 w-14 shrink-0 bg-stone-100 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-obsidian">{item.name}</p>
                  <p className="text-xs text-stone-500">
                    Qty {item.quantity}
                    {item.selectedSize ? ` · Size ${item.selectedSize}` : ''}
                    {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-bold tabular-nums text-obsidian">
                  {formatDA(item.lineTotal)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-stone-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-600">Subtotal</dt>
              <dd className="tabular-nums text-obsidian">{formatDA(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-600">Delivery Fee</dt>
              <dd className="tabular-nums text-obsidian">
                {order.deliveryFee === 0 ? 'Free' : formatDA(order.deliveryFee)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-3 font-bold">
              <dt className="text-obsidian uppercase tracking-[0.08em]">Total Due on Delivery</dt>
              <dd className="font-display text-2xl tabular-nums text-obsidian">
                {formatDA(order.total)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 bg-obsidian px-8 py-3.5 text-xs font-bold tracking-[0.16em] text-ivory uppercase transition hover:bg-gold-600"
          >
            Continue Shopping <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 border border-stone-300 bg-white px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-obsidian uppercase hover:border-obsidian"
          >
            Back Home
          </Link>
        </div>
      </div>
    </div>
  );
}
