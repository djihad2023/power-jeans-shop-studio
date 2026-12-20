import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useOutletContext } from '@/lib/router-compat';
import { Search, Phone, Eye, Bell, Archive, RefreshCw } from 'lucide-react';
import { api } from '@/api/client';
import { formatDA, formatDateTime, formatPhoneForTel } from '../../utils/format';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import OrderDetailModal from '../components/OrderDetailModal';
import ConfirmModal from '../components/ConfirmModal';

const STATUS_TABS = ['all', 'Pending', 'Confirmed', 'Preparing', 'Shipped', 'Delivered', 'Cancelled'];

export default function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { refreshAlerts } = useOutletContext() || {};
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [unseenCount, setUnseenCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [archived, setArchived] = useState('false');

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getAdminOrders({
        status,
        search: search.trim() || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        archived,
      });
      setOrders(res.data || []);
      setUnseenCount(res.meta?.unseenCount || 0);
      refreshAlerts?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [status, search, startDate, endDate, archived, refreshAlerts, showToast]);

  useEffect(() => {
    const t = setTimeout(loadOrders, 200);
    return () => clearTimeout(t);
  }, [loadOrders]);

  const handleOpenOrder = async (order) => {
    setSelectedOrder(order);
    if (!order.isSeen) {
      try {
        const res = await api.getAdminOrder(order._id);
        setSelectedOrder(res.data);
        loadOrders();
      } catch {
        // fallback already showing list item
      }
    }
  };

  const handleQuickStatus = async (orderId, nextStatus) => {
    try {
      await api.updateOrderStatus(orderId, nextStatus);
      showToast(`Order moved to ${nextStatus}`);
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteOrder(deleteTarget._id);
      showToast(`Order ${deleteTarget.orderRef} deleted.`);
      if (selectedOrder?._id === deleteTarget._id) setSelectedOrder(null);
      setDeleteTarget(null);
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkAllSeen = async () => {
    try {
      await api.markAllOrdersSeen();
      showToast('All new order alerts cleared.', 'info');
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Order Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track, confirm, and fulfill guest orders received from the storefront.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {unseenCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllSeen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Bell className="h-3.5 w-3.5" /> Mark {unseenCount} Seen
            </button>
          )}
          <button
            type="button"
            onClick={loadOrders}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setStatus(tab);
              const next = new URLSearchParams(searchParams);
              if (tab === 'all') next.delete('status');
              else next.set('status', tab);
              setSearchParams(next);
            }}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              status === tab
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
            }`}
          >
            {tab === 'all' ? 'All Statuses' : tab === 'Pending' ? 'New / Pending' : tab === 'Shipped' ? 'Out for Delivery' : tab}
          </button>
        ))}
      </div>

      {/* Search & Date Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ref, customer, phone, commune…"
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-slate-900 focus:outline-hidden"
          />
        </div>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
          aria-label="Start date"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
          aria-label="End date"
        />
        <select
          value={archived}
          onChange={(e) => setArchived(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-hidden"
        >
          <option value="false">Active Orders</option>
          <option value="true">Archived Only</option>
          <option value="all">Include Archived</option>
        </select>
      </div>

      {/* Orders Table (Desktop) & Card List (Mobile) */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[940px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Order Ref</th>
                <th className="px-4 py-3">Customer / Phone</th>
                <th className="px-4 py-3">Delivery Address</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-slate-500">
                    Loading orders…
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-slate-500">
                    No orders match your current filters.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr
                    key={order._id}
                    className={`transition hover:bg-slate-50/90 ${
                      !order.isSeen && order.status === 'Pending' ? 'bg-rose-50/35' : ''
                    }`}
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenOrder(order)}
                        className="font-bold text-slate-900 tabular-nums hover:text-amber-700"
                      >
                        {order.orderRef}
                      </button>
                      {!order.isSeen && order.status === 'Pending' && (
                        <span className="ml-2 rounded-sm bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                          New
                        </span>
                      )}
                      {order.archived && (
                        <span className="ml-1 inline-flex items-center rounded-sm bg-slate-200 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                          <Archive className="mr-0.5 h-2.5 w-2.5" /> Arch
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{order.customer.fullName}</p>
                      <a
                        href={`tel:${formatPhoneForTel(order.customer.phone)}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:underline tabular-nums"
                      >
                        <Phone className="h-3 w-3" /> {order.customer.phone}
                      </a>
                    </td>
                    <td className="max-w-[200px] px-4 py-3.5 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">
                        {order.customer.commune}, {order.customer.wilaya}
                      </p>
                      <p className="truncate">{order.customer.address}</p>
                    </td>
                    <td className="max-w-[200px] px-4 py-3.5 text-xs text-slate-600">
                      {order.items.slice(0, 2).map((i, idx) => (
                        <p key={idx} className="truncate">
                          <strong>{i.quantity}×</strong> {i.name}
                          {i.selectedSize ? ` (${i.selectedSize})` : ''}
                        </p>
                      ))}
                      {order.items.length > 2 && (
                        <p className="text-slate-400">+{order.items.length - 2} more</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {order.customer.deliveryMethod === 'office' ? 'Pickup Point' : 'Home Delivery'}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatDA(order.total)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={order.status}
                        onChange={(e) => handleQuickStatus(order._id, e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-hidden"
                      >
                        <option value="Pending">New / Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Preparing">Preparing</option>
                        <option value="Shipped">Out for Delivery</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenOrder(order)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {loading ? (
            <p className="p-8 text-center text-sm text-slate-500">Loading orders…</p>
          ) : orders.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No orders found.</p>
          ) : (
            orders.map((order) => (
              <div key={order._id} className={`p-4 space-y-2.5 ${!order.isSeen && order.status === 'Pending' ? 'bg-rose-50/40' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 tabular-nums">{order.orderRef}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(order.createdAt)}</p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-800">{order.customer.fullName}</span>
                  <span className="font-bold tabular-nums text-slate-900">{formatDA(order.total)}</span>
                </div>
                <p className="text-xs text-slate-600">
                  {order.customer.commune} · {order.items.reduce((s, i) => s + i.quantity, 0)} item(s) ·{' '}
                  {order.customer.deliveryMethod === 'office' ? 'Pickup' : 'Home'}
                </p>
                <div className="flex gap-2 pt-1">
                  <a
                    href={`tel:${formatPhoneForTel(order.customer.phone)}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 py-2 text-xs font-semibold text-slate-700"
                  >
                    <Phone className="h-3.5 w-3.5" /> Call
                  </a>
                  <button
                    type="button"
                    onClick={() => handleOpenOrder(order)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white"
                  >
                    <Eye className="h-3.5 w-3.5" /> Open Order
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onUpdated={(updated) => {
          setSelectedOrder(updated);
          loadOrders();
        }}
        onRequestDelete={(target) => setDeleteTarget(target)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Order"
        message={`Permanently delete order ${deleteTarget?.orderRef}? Consider archiving instead to keep sales records.`}
        confirmLabel="Delete Permanently"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
