import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, Outlet, Link, useNavigate } from '@/lib/router-compat';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  FolderKanban,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  ExternalLink,
  Mail,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api, resolveAssetUrl } from '@/api/client';
import { useToast } from '../../context/ToastContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart, badgeKey: 'orders' },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
  { to: '/admin/messages', label: 'Messages', icon: Mail, badgeKey: 'messages' },
  { to: '/admin/settings', label: 'Store Settings', icon: Settings },
];

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unseenOrders, setUnseenOrders] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const pollAlerts = useCallback(async () => {
    try {
      const res = await api.getDashboardStats();
      setUnseenOrders(res.data?.orders?.unseen || 0);
      setUnreadMessages(res.data?.unreadMessages || 0);
    } catch {
      // silent polling failure
    }
  }, []);

  useEffect(() => {
    pollAlerts();
    const timer = setInterval(pollAlerts, 25000);
    return () => clearInterval(timer);
  }, [pollAlerts]);

  const handleLogout = () => {
    logout();
    showToast('Signed out of admin dashboard.', 'info');
    navigate('/admin/login', { replace: true });
  };

  const handleClearNotifications = async () => {
    try {
      await api.markAllOrdersSeen();
      setUnseenOrders(0);
      navigate('/admin/orders?status=Pending');
    } catch {
      navigate('/admin/orders');
    }
  };

  const navLinkClasses = ({ isActive }) =>
    `flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-amber-500/15 text-amber-400'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen bg-[#F4F6F8] text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
          aria-label="Close sidebar"
        />
      )}

      {/* Dark Operational Sidebar Rail */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-900 text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link to="/admin" className="flex items-center gap-2.5">
            <img
              src={resolveAssetUrl('/images/power-logo.jpg')}
              alt="Power Jeans"
              className="h-9 w-9 rounded-full border border-amber-500/40 object-cover"
            />
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-wide text-white">POWER JEANS</p>
              <p className="text-[11px] font-medium text-amber-400">Admin Console</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-sm p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end, badgeKey }) => {
            const count = badgeKey === 'orders' ? unseenOrders : badgeKey === 'messages' ? unreadMessages : 0;
            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setSidebarOpen(false)}
                className={navLinkClasses}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
                  {label}
                </span>
                {count > 0 && (
                  <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                    {count}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom links */}
        <div className="border-t border-slate-800 p-3 space-y-1">
          <Link
            to="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <span>View Live Store</span>
            <ExternalLink className="h-4 w-4 text-slate-400" />
          </Link>

          <div className="flex items-center justify-between rounded-lg bg-slate-800/70 px-3 py-2.5 mt-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{admin?.name || 'Admin'}</p>
              <p className="truncate text-[11px] text-slate-400">{admin?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="ml-2 shrink-0 rounded-md p-1.5 text-slate-400 transition hover:bg-slate-700 hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-slate-500">Jijel, Algeria · Operations Portal</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Live New Order Notification Pill */}
            <button
              type="button"
              onClick={handleClearNotifications}
              className={`relative inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                unseenOrders > 0
                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="relative">
                <Bell className="h-4 w-4" />
                {unseenOrders > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-rose-500 animate-pulseDot" />
                )}
              </span>
              {unseenOrders > 0 ? (
                <span className="tabular-nums">{unseenOrders} New Order{unseenOrders > 1 ? 's' : ''}</span>
              ) : (
                <span className="hidden sm:inline">All caught up</span>
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet context={{ refreshAlerts: pollAlerts, unseenOrders }} />
        </main>
      </div>
    </div>
  );
}
