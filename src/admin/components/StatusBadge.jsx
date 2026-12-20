import React from 'react';

const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
  Preparing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Shipped: 'bg-purple-50 text-purple-700 border-purple-200',
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const LABELS = {
  Pending: 'New / Pending',
  Confirmed: 'Confirmed',
  Preparing: 'Preparing',
  Shipped: 'Out for Delivery',
  Delivered: 'Delivered',
  Cancelled: 'Cancelled',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${style}`}
    >
      {LABELS[status] || status}
    </span>
  );
}
