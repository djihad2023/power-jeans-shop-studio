import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from '@/lib/router-compat';
import {
  ShoppingCart,
  Clock,
  CheckCircle2,
  PackageCheck,
  XCircle,
  Package,
  AlertTriangle,
  Banknote,
  ArrowRight,
  Bell,
} from 'lucide-react';
import { api, resolveAssetUrl } from '@/api/client';
import { formatDA, formatDateTime } from '../../utils/format';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';

export default function AdminOverviewPage() {
  const { refreshAlerts } = useOutletContext() || {};
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const res = await api.getDashboardStats();
        if (active) {
          setStats(res.data);
          refreshAlerts?.();
        }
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
  }, [refreshAlerts]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const maxDaily = Math.max(1, ...(stats.dailySales || []).map((d) => d.revenue));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-slate-500">
            Live order performance, inventory health, and revenue summary for Power Jeans Jijel.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link
            to="/admin/products"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Manage Products
          </Link>
          <Link
            to="/admin/orders"
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Manage Orders
          </Link>
        </div>
      </div>

      {/* Unseen Order Alert Banner */}
      {stats.orders.unseen > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-5 py-3.5">
          <div className="flex items-center gap-3 text-sm font-medium text-rose-800">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500 text-white">
              <Bell className="h-4 w-4" />
            </span>
            <span>
              You have <strong>{stats.orders.unseen}</strong> newly received order
              {stats.orders.unseen > 1 ? 's' : ''} awaiting review and confirmation.
            </span>
          </div>
          <Link
            to="/admin/orders?status=Pending"
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Review Now <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* 8 KPI Cards matching all requested stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Sales"
          value={formatDA(stats.sales.totalRevenue)}
          hint={`Delivered: ${formatDA(stats.sales.deliveredRevenue)}`}
          icon={Banknote}
          tone="emerald"
        />
        <StatCard
          label="Total Orders"
          value={stats.orders.total}
          hint={`Avg value: ${formatDA(stats.sales.avgOrderValue)}`}
          icon={ShoppingCart}
          tone="slate"
        />
        <StatCard
          label="Pending Orders"
          value={stats.orders.pending}
          hint="Need confirmation call"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Confirmed Orders"
          value={stats.orders.confirmed}
          hint={`${stats.orders.preparing} preparing · ${stats.orders.shipped} out`}
          icon={CheckCircle2}
          tone="sky"
        />
        <StatCard
          label="Completed Orders"
          value={stats.orders.completed}
          hint="Delivered & collected"
          icon={PackageCheck}
          tone="emerald"
        />
        <StatCard
          label="Cancelled Orders"
          value={stats.orders.cancelled}
          hint="Stock automatically restored"
          icon={XCircle}
          tone="rose"
        />
        <StatCard
          label="Total Products"
          value={stats.products.total}
          hint={`${stats.products.active} active across ${stats.categories} categories`}
          icon={Package}
          tone="indigo"
        />
        <StatCard
          label="Low Stock Items"
          value={stats.products.lowStock}
          hint={`${stats.products.outOfStock} completely sold out`}
          icon={AlertTriangle}
          tone={stats.products.lowStock > 0 ? 'amber' : 'emerald'}
        />
      </div>

      {/* Analytics Row: 7-Day Revenue Chart + Low Stock Alerts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">7-Day Revenue Trend</h2>
              <p className="text-xs text-slate-500">Excluding cancelled orders (DA)</p>
            </div>
          </div>

          {stats.dailySales?.length ? (
            <div className="mt-6 flex h-52 items-end gap-3 border-b border-slate-200 pb-2">
              {stats.dailySales.map((day) => {
                const heightPct = Math.max(8, (day.revenue / maxDaily) * 100);
                return (
                  <div key={day._id} className="group flex flex-1 flex-col items-center justify-end gap-1.5 h-full">
                    <span className="text-[10px] font-semibold text-slate-600 tabular-nums opacity-80 group-hover:opacity-100">
                      {Math.round(day.revenue / 1000)}k
                    </span>
                    <div
                      className="w-full max-w-[48px] rounded-t-md bg-slate-900 transition group-hover:bg-amber-500"
                      style={{ height: `${heightPct}%` }}
                      title={`${day._id}: ${formatDA(day.revenue)} (${day.count} orders)`}
                    />
                    <span className="text-[10px] text-slate-500">
                      {day._id.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex h-44 items-center justify-center text-sm text-slate-400">
              No sales recorded in the past 7 days.
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Low Stock Watchlist</h2>
            <Link to="/admin/products" className="text-xs font-semibold text-amber-700 hover:underline">
              View all
            </Link>
          </div>
          {stats.lowStockProducts?.length ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {stats.lowStockProducts.map((item) => (
                <li key={item._id} className="flex items-center gap-3 py-2.5">
                  <img
                    src={resolveAssetUrl(item.images?.[0])}
                    alt={item.name}
                    className="h-10 w-9 rounded-sm bg-slate-100 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">{item.category?.name || 'Uncategorized'}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      item.stock === 0
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.stock === 0 ? 'Sold out' : `${item.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-8 text-center text-sm text-slate-500">All products are well stocked.</p>
          )}
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
          <Link to="/admin/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline">
            All orders <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Order Ref</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Commune</th>
                <th className="px-5 py-3">Items</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(stats.recentOrders || []).map((order) => (
                <tr key={order._id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-semibold text-slate-900 tabular-nums">
                    <Link to={`/admin/orders?search=${order.orderRef}`} className="hover:text-amber-700">
                      {order.orderRef}
                    </Link>
                    {!order.isSeen && order.status === 'Pending' && (
                      <span className="ml-2 inline-block h-2 w-2 rounded-full bg-rose-500" title="New" />
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">{order.customer.fullName}</p>
                    <p className="text-xs text-slate-500 tabular-nums">{order.customer.phone}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{order.customer.commune}</td>
                  <td className="px-5 py-3.5 text-slate-600 tabular-nums">
                    {order.items.reduce((s, i) => s + i.quantity, 0)}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-slate-900 tabular-nums">
                    {formatDA(order.total)}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {formatDateTime(order.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(!stats.recentOrders || stats.recentOrders.length === 0) && (
            <p className="py-12 text-center text-sm text-slate-500">No orders received yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
