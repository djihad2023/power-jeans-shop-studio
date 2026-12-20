import React, { useState, useEffect } from 'react';
import { X, Phone, MapPin, Truck, Store, Archive, Trash2, MessageCircle } from 'lucide-react';
import { api, resolveAssetUrl } from '@/api/client';
import { formatDA, formatDateTime, formatPhoneForTel } from '../../utils/format';
import { useToast } from '../../context/ToastContext';
import StatusBadge from './StatusBadge';

const STATUS_OPTIONS = [
  { value: 'Pending', label: 'New / Pending' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'Preparing', label: 'Preparing' },
  { value: 'Shipped', label: 'Shipped / Out for Delivery' },
  { value: 'Delivered', label: 'Delivered' },
  { value: 'Cancelled', label: 'Cancelled' },
];

export default function OrderDetailModal({ order, onClose, onUpdated, onRequestDelete }) {
  const { showToast } = useToast();
  const [nextStatus, setNextStatus] = useState(order?.status || 'Pending');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (order) {
      setNextStatus(order.status);
      setNote('');
    }
  }, [order]);

  if (!order) return null;

  const handleStatusSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await api.updateOrderStatus(order._id, nextStatus, note);
      showToast(`Order ${order.orderRef} updated to ${nextStatus}`);
      onUpdated(res.data);
      setNote('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = async () => {
    try {
      const res = await api.archiveOrder(order._id, !order.archived);
      showToast(res.data.archived ? 'Order archived.' : 'Order restored.');
      onUpdated(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const telPhone = formatPhoneForTel(order.customer.phone);
  const waPhone = telPhone.startsWith('0') ? `213${telPhone.slice(1)}` : telPhone.replace('+', '');

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-[1px]"
        aria-label="Close"
      />
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 tabular-nums">{order.orderRef}</h2>
              <p className="text-xs text-slate-500">Placed {formatDateTime(order.createdAt)}</p>
            </div>
            <StatusBadge status={order.status} />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Customer & Contact */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Customer</h3>
              <p className="mt-2 text-base font-bold text-slate-900">{order.customer.fullName}</p>
              <p className="mt-0.5 text-sm font-medium text-slate-700 tabular-nums">
                {order.customer.phone}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={`tel:${telPhone}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Phone className="h-3.5 w-3.5" /> Call Customer
                </a>
                <a
                  href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                    `Hello ${order.customer.fullName}, regarding your Power Jeans order ${order.orderRef}...`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Delivery</h3>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                {order.customer.deliveryMethod === 'office' ? (
                  <>
                    <Store className="h-4 w-4 text-amber-600" /> Office / Pickup Point
                  </>
                ) : (
                  <>
                    <Truck className="h-4 w-4 text-amber-600" /> Home Delivery
                  </>
                )}
              </p>
              <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span>
                  {order.customer.address} — <strong>{order.customer.commune}</strong>,{' '}
                  {order.customer.wilaya}
                </span>
              </p>
              {order.customer.notes && (
                <p className="mt-2 rounded-sm bg-white p-2 text-xs italic text-slate-600 border border-slate-200">
                  Note: &ldquo;{order.customer.notes}&rdquo;
                </p>
              )}
            </div>
          </div>

          {/* Ordered Items */}
          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Ordered Items ({order.items.reduce((s, i) => s + i.quantity, 0)})
              </h3>
            </div>
            <ul className="divide-y divide-slate-100">
              {order.items.map((item, idx) => (
                <li key={idx} className="flex items-center gap-3.5 px-4 py-3">
                  <img
                    src={resolveAssetUrl(item.image)}
                    alt={item.name}
                    className="h-14 w-12 shrink-0 rounded-sm bg-slate-100 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {[
                        item.selectedSize && `Size: ${item.selectedSize}`,
                        item.selectedColor,
                        `${item.quantity} × ${formatDA(item.unitPrice)}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
                    {formatDA(item.lineTotal)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-sm space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatDA(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Fee</span>
                <span className="tabular-nums">
                  {order.deliveryFee === 0 ? 'Free' : formatDA(order.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>Total (Cash on Delivery)</span>
                <span className="tabular-nums">{formatDA(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Update Status Form */}
          <form onSubmit={handleStatusSave} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Update Order Status
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium focus:border-slate-900 focus:outline-hidden"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note (e.g. confirmed by call)"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden sm:col-span-2"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleArchiveToggle}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Archive className="h-3.5 w-3.5" /> {order.archived ? 'Restore' : 'Archive'}
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete(order)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {saving ? 'Updating…' : 'Save Status'}
              </button>
            </div>
          </form>

          {/* Status History Timeline */}
          {order.statusHistory?.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Status History
              </h3>
              <ul className="mt-2.5 space-y-2 border-l-2 border-slate-200 pl-4">
                {[...order.statusHistory].reverse().map((h, i) => (
                  <li key={i} className="text-xs">
                    <span className="font-bold text-slate-800">{h.status}</span>{' '}
                    <span className="text-slate-400">· {formatDateTime(h.changedAt)} ({h.changedBy})</span>
                    {h.note && <p className="mt-0.5 text-slate-600">{h.note}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
