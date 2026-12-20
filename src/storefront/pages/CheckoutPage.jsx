import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from '@/lib/router-compat';
import { Truck, Store, ShieldCheck, AlertCircle, Lock, ArrowRight } from 'lucide-react';
import { api, resolveAssetUrl } from '@/api/client';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import { formatDA } from '../../utils/format';
import { validateCheckoutForm, normalizePhone } from '../../utils/validation';

const DEFAULT_JIJEL_COMMUNES = [
  'Jijel', 'Taher', 'El Milia', 'El Aouana', 'Ziama Mansouriah', 'Chekfa',
  'Emir Abdelkader', 'Kaous', 'Texenna', 'El Kennar Nouchfi', 'Sidi Abdelaziz',
  'Chahna', 'El Ancer', 'Sidi Marouf', 'Settara',
].map((name) => ({ name, homeAvailable: true, officeAvailable: true, homeFee: null, officeFee: null }));

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { settings } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const communes = useMemo(
    () => (settings.communes?.length ? settings.communes : DEFAULT_JIJEL_COMMUNES),
    [settings.communes]
  );

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    wilaya: settings.defaultWilaya || 'Jijel',
    commune: 'Jijel',
    address: '',
    deliveryMethod: 'home',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      wilaya: settings.defaultWilaya || 'Jijel',
    }));
  }, [settings.defaultWilaya]);

  const selectedCommune = useMemo(
    () => communes.find((c) => c.name === form.commune) || null,
    [communes, form.commune]
  );

  const homeAvailable = selectedCommune ? selectedCommune.homeAvailable !== false : true;
  const officeAvailable = selectedCommune ? selectedCommune.officeAvailable !== false : true;

  // Automatically fallback if chosen method becomes unavailable for new commune
  useEffect(() => {
    if (form.deliveryMethod === 'office' && !officeAvailable && homeAvailable) {
      setForm((prev) => ({ ...prev, deliveryMethod: 'home' }));
    } else if (form.deliveryMethod === 'home' && !homeAvailable && officeAvailable) {
      setForm((prev) => ({ ...prev, deliveryMethod: 'office' }));
    }
  }, [homeAvailable, officeAvailable, form.deliveryMethod]);

  const deliveryFee = useMemo(() => {
    if (settings.freeDeliveryThreshold > 0 && subtotal >= settings.freeDeliveryThreshold) {
      return 0;
    }
    if (form.deliveryMethod === 'office') {
      if (selectedCommune && typeof selectedCommune.officeFee === 'number') {
        return selectedCommune.officeFee;
      }
      return Number(settings.deliveryFeeOffice ?? 250);
    }
    if (selectedCommune && typeof selectedCommune.homeFee === 'number') {
      return selectedCommune.homeFee;
    }
    return Number(settings.deliveryFeeHome ?? 400);
  }, [settings, subtotal, selectedCommune, form.deliveryMethod]);

  const homeFeePreview = useMemo(() => {
    if (settings.freeDeliveryThreshold > 0 && subtotal >= settings.freeDeliveryThreshold) return 0;
    if (selectedCommune && typeof selectedCommune.homeFee === 'number') return selectedCommune.homeFee;
    return Number(settings.deliveryFeeHome ?? 400);
  }, [settings, subtotal, selectedCommune]);

  const officeFeePreview = useMemo(() => {
    if (settings.freeDeliveryThreshold > 0 && subtotal >= settings.freeDeliveryThreshold) return 0;
    if (selectedCommune && typeof selectedCommune.officeFee === 'number') return selectedCommune.officeFee;
    return Number(settings.deliveryFeeOffice ?? 250);
  }, [settings, subtotal, selectedCommune]);

  const total = subtotal + deliveryFee;

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const validationErrors = validateCheckoutForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      showToast('Please check the highlighted delivery fields.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        customer: {
          fullName: form.fullName.trim(),
          phone: normalizePhone(form.phone),
          wilaya: form.wilaya,
          commune: form.commune,
          address: form.address.trim(),
          deliveryMethod: form.deliveryMethod,
          notes: form.notes.trim(),
        },
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          selectedSize: item.selectedSize || '',
          selectedColor: item.selectedColor || '',
        })),
      };

      const res = await api.createOrder(payload);
      clearCart();
      showToast('Order placed successfully!');
      navigate(`/order-confirmation/${res.data.orderRef}`, {
        state: { order: res.data },
        replace: true,
      });
    } catch (err) {
      setSubmitError(err.message);
      showToast(err.message, 'error', 4500);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-obsidian">
          Your bag is empty
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Add at least one product before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-block bg-obsidian px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-ivory uppercase hover:bg-gold-600"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="page-enter bg-ivory py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 border-b border-stone-200 pb-6">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-600 uppercase">
            Guest Checkout · No Account Required
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold tracking-[0.04em] text-obsidian uppercase">
            Delivery Details & Order
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-10 lg:grid-cols-12">
          {/* Left: Delivery Form */}
          <div className="space-y-6 lg:col-span-7">
            {submitError && (
              <div className="flex items-start gap-3 border border-red-300 bg-red-50 px-4 py-3.5 text-sm text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="border border-stone-200 bg-white p-5 sm:p-7">
              <h2 className="font-display text-xl font-bold tracking-[0.06em] text-obsidian uppercase">
                1. Contact Information
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-[0.1em] text-stone-700">
                    Full Name *
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    placeholder="e.g. Amine Benali"
                    className={`mt-1.5 w-full border px-3.5 py-3 text-sm text-obsidian focus:outline-hidden ${
                      errors.fullName ? 'border-red-500 bg-red-50/40' : 'border-stone-300 focus:border-gold-500'
                    }`}
                  />
                  {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
                </div>

                <div>
                  <label htmlFor="phone" className="block text-xs font-semibold uppercase tracking-[0.1em] text-stone-700">
                    Phone Number *
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="e.g. 0550 12 34 56"
                    className={`mt-1.5 w-full border px-3.5 py-3 text-sm text-obsidian focus:outline-hidden ${
                      errors.phone ? 'border-red-500 bg-red-50/40' : 'border-stone-300 focus:border-gold-500'
                    }`}
                  />
                  {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
                </div>
              </div>
            </div>

            <div className="border border-stone-200 bg-white p-5 sm:p-7">
              <h2 className="font-display text-xl font-bold tracking-[0.06em] text-obsidian uppercase">
                2. Delivery Location
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="wilaya" className="block text-xs font-semibold uppercase tracking-[0.1em] text-stone-700">
                    Wilaya
                  </label>
                  <input
                    id="wilaya"
                    type="text"
                    value={form.wilaya}
                    onChange={(e) => updateField('wilaya', e.target.value)}
                    className="mt-1.5 w-full border border-stone-300 bg-alabaster px-3.5 py-3 text-sm font-semibold text-obsidian focus:border-gold-500 focus:outline-hidden"
                  />
                  <p className="mt-1 text-[11px] text-stone-500">18 — Jijel preselected by default.</p>
                </div>

                <div>
                  <label htmlFor="commune" className="block text-xs font-semibold uppercase tracking-[0.1em] text-stone-700">
                    Commune / City *
                  </label>
                  <select
                    id="commune"
                    value={form.commune}
                    onChange={(e) => updateField('commune', e.target.value)}
                    className={`mt-1.5 w-full border bg-white px-3.5 py-3 text-sm text-obsidian focus:outline-hidden ${
                      errors.commune ? 'border-red-500' : 'border-stone-300 focus:border-gold-500'
                    }`}
                  >
                    {communes.map((c) => (
                      <option key={c.name} value={c.name} disabled={!c.homeAvailable && !c.officeAvailable}>
                        {c.name}
                        {!c.homeAvailable && !c.officeAvailable ? ' (Unavailable)' : ''}
                      </option>
                    ))}
                  </select>
                  {errors.commune && <p className="mt-1 text-xs text-red-600">{errors.commune}</p>}
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="address" className="block text-xs font-semibold uppercase tracking-[0.1em] text-stone-700">
                  Detailed Delivery Address *
                </label>
                <input
                  id="address"
                  type="text"
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder="Neighborhood, street, building, floor, or nearby landmark"
                  className={`mt-1.5 w-full border px-3.5 py-3 text-sm text-obsidian focus:outline-hidden ${
                    errors.address ? 'border-red-500 bg-red-50/40' : 'border-stone-300 focus:border-gold-500'
                  }`}
                />
                {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}
              </div>
            </div>

            <div className="border border-stone-200 bg-white p-5 sm:p-7">
              <h2 className="font-display text-xl font-bold tracking-[0.06em] text-obsidian uppercase">
                3. Delivery Method
              </h2>

              <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-3.5 border p-4 transition ${
                    form.deliveryMethod === 'home'
                      ? 'border-obsidian bg-alabaster ring-1 ring-obsidian'
                      : 'border-stone-300 bg-white hover:border-obsidian'
                  } ${!homeAvailable ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value="home"
                    checked={form.deliveryMethod === 'home'}
                    disabled={!homeAvailable}
                    onChange={() => updateField('deliveryMethod', 'home')}
                    className="mt-1 accent-obsidian"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-bold text-obsidian">
                        <Truck className="h-4 w-4 text-gold-600" /> Home Delivery
                      </span>
                      <span className="text-xs font-bold tabular-nums text-obsidian">
                        {homeFeePreview === 0 ? 'Free' : formatDA(homeFeePreview)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {homeAvailable ? 'Delivered directly to your door.' : 'Not available for this commune.'}
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3.5 border p-4 transition ${
                    form.deliveryMethod === 'office'
                      ? 'border-obsidian bg-alabaster ring-1 ring-obsidian'
                      : 'border-stone-300 bg-white hover:border-obsidian'
                  } ${!officeAvailable ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value="office"
                    checked={form.deliveryMethod === 'office'}
                    disabled={!officeAvailable}
                    onChange={() => updateField('deliveryMethod', 'office')}
                    className="mt-1 accent-obsidian"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-bold text-obsidian">
                        <Store className="h-4 w-4 text-gold-600" /> Office / Pickup
                      </span>
                      <span className="text-xs font-bold tabular-nums text-obsidian">
                        {officeFeePreview === 0 ? 'Free' : formatDA(officeFeePreview)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {officeAvailable
                        ? 'Collect at nearest stop-desk or boutique.'
                        : 'Not available for this commune.'}
                    </p>
                  </div>
                </label>
              </div>

              <div className="mt-5">
                <label htmlFor="notes" className="block text-xs font-semibold uppercase tracking-[0.1em] text-stone-700">
                  Additional Notes (Optional)
                </label>
                <textarea
                  id="notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="Preferred call time, size instructions, or landmark details..."
                  className="mt-1.5 w-full border border-stone-300 px-3.5 py-2.5 text-sm text-obsidian focus:border-gold-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Right: Order Summary */}
          <aside className="lg:col-span-5">
            <div className="sticky top-32 border border-stone-200 bg-white p-5 sm:p-7">
              <h2 className="font-display text-2xl font-bold tracking-[0.06em] text-obsidian uppercase">
                Order Summary
              </h2>

              <ul className="mt-5 max-h-[340px] divide-y divide-stone-200 overflow-y-auto pr-1">
                {items.map((item) => (
                  <li key={item.key} className="flex items-center gap-3.5 py-3.5 first:pt-0">
                    <div className="relative h-16 w-14 shrink-0 overflow-hidden bg-stone-100">
                      <img
                        src={resolveAssetUrl(item.image)}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute -right-1 -top-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-obsidian text-[10px] font-bold text-gold-300 tabular-nums">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-obsidian">{item.name}</p>
                      <p className="text-xs text-stone-500">
                        {[item.selectedSize && `Size ${item.selectedSize}`, item.selectedColor, `${item.quantity} × ${formatDA(item.unitPrice)}`]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-bold tabular-nums text-obsidian">
                      {formatDA(item.unitPrice * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>

              <dl className="mt-5 space-y-2.5 border-y border-stone-200 py-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-stone-600">Subtotal</dt>
                  <dd className="font-semibold tabular-nums text-obsidian">{formatDA(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone-600">
                    Delivery ({form.deliveryMethod === 'office' ? 'Pickup' : 'Home'} · {form.commune})
                  </dt>
                  <dd className="font-semibold tabular-nums text-obsidian">
                    {deliveryFee === 0 ? (
                      <span className="text-olive">Free</span>
                    ) : (
                      formatDA(deliveryFee)
                    )}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone-600">Payment Method</dt>
                  <dd className="font-semibold text-obsidian">Cash on Delivery</dd>
                </div>
              </dl>

              <div className="mt-5 flex items-baseline justify-between">
                <span className="text-xs font-bold tracking-[0.14em] text-obsidian uppercase">
                  Total to Pay
                </span>
                <span className="font-display text-3xl font-bold tabular-nums text-obsidian sm:text-4xl">
                  {formatDA(total)}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 flex h-13 w-full items-center justify-center gap-2 bg-obsidian py-4 text-xs font-bold tracking-[0.16em] text-ivory uppercase transition hover:bg-gold-600 disabled:cursor-wait disabled:opacity-60"
              >
                {submitting ? (
                  'Submitting Order...'
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 text-gold-400" /> Place Order · {formatDA(total)}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-stone-500">
                <ShieldCheck className="h-3.5 w-3.5 text-gold-600" />
                <span>Our Jijel team calls to confirm before dispatch.</span>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
