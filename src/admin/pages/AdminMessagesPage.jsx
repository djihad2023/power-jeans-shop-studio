import React, { useEffect, useState, useCallback } from 'react';
import { useOutletContext } from '@/lib/router-compat';
import { Mail, Phone, CheckCircle2 } from 'lucide-react';
import { api } from '@/api/client';
import { formatDateTime, formatPhoneForTel } from '../../utils/format';
import { useToast } from '../../context/ToastContext';

export default function AdminMessagesPage() {
  const { refreshAlerts } = useOutletContext() || {};
  const { showToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getContactMessages();
      setMessages(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkRead = async (id) => {
    try {
      await api.markMessageRead(id);
      load();
      refreshAlerts?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Customer Messages</h1>
        <p className="mt-1 text-sm text-slate-500">
          Inquiries submitted through the Contact page on your storefront.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading messages…</p>
      ) : messages.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <Mail className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm text-slate-500">No messages received yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => (
            <div
              key={msg._id}
              className={`rounded-xl border p-5 shadow-xs transition ${
                msg.isRead ? 'border-slate-200 bg-white' : 'border-amber-300 bg-amber-50/40'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900">{msg.name}</h3>
                    {!msg.isRead && (
                      <span className="rounded-sm bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 uppercase">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {msg.subject} · {formatDateTime(msg.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${formatPhoneForTel(msg.phone)}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <Phone className="h-3.5 w-3.5" /> {msg.phone}
                  </a>
                  {!msg.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(msg._id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Read
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-700 whitespace-pre-line">{msg.message}</p>
              {msg.email && <p className="mt-2 text-xs text-slate-500">Email: {msg.email}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
