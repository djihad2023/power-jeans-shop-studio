import React, { useState } from 'react';
import { MapPin, Phone, Mail, Instagram, Facebook, Send, CheckCircle2, Clock } from 'lucide-react';
import { api } from '@/api/client';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';

export default function ContactPage() {
  const { settings } = useStore();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    subject: 'Product Availability / Sizing',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.phone.trim() || form.message.trim().length < 5) {
      setError('Please enter your name, phone number, and a brief message.');
      return;
    }
    try {
      setSubmitting(true);
      await api.submitContact(form);
      setSent(true);
      setForm({ name: '', phone: '', email: '', subject: 'Product Availability / Sizing', message: '' });
      showToast('Message sent to our Jijel team!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-enter bg-ivory">
      <section className="border-b border-stone-200 bg-alabaster">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] text-gold-600 uppercase">
            <span className="h-px w-6 bg-gold-500" /> Get In Touch
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-[0.04em] text-obsidian uppercase sm:text-5xl">
            Contact & Jijel Boutiques
          </h1>
          <p className="mt-2 max-w-xl text-sm text-stone-600">
            Questions about sizing, colors, or delivery across Jijel and Algeria? Reach us directly or send a message below.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Contact Details */}
          <div className="space-y-6 lg:col-span-5">
            <div className="border border-stone-200 bg-white p-6">
              <h2 className="font-display text-2xl font-bold uppercase text-obsidian">
                Direct Channels
              </h2>
              <div className="mt-5 space-y-4 text-sm">
                <a
                  href={`tel:${(settings.phone || '').replace(/[^\d+]/g, '')}`}
                  className="flex items-center gap-3 text-obsidian transition hover:text-gold-600"
                >
                  <span className="flex h-10 w-10 items-center justify-center border border-gold-500/30 bg-alabaster text-gold-600">
                    <Phone className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-500">
                      Phone / WhatsApp
                    </p>
                    <p className="font-semibold">{settings.phone}</p>
                  </div>
                </a>

                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-center gap-3 text-obsidian transition hover:text-gold-600"
                >
                  <span className="flex h-10 w-10 items-center justify-center border border-gold-500/30 bg-alabaster text-gold-600">
                    <Mail className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-500">
                      Email
                    </p>
                    <p className="font-semibold">{settings.email}</p>
                  </div>
                </a>

                <div className="flex gap-3 pt-2">
                  <a
                    href={settings.socialLinks?.instagram || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 bg-obsidian py-3 text-xs font-semibold tracking-[0.12em] text-ivory uppercase hover:bg-gold-600"
                  >
                    <Instagram className="h-4 w-4 text-gold-400" /> Instagram
                  </a>
                  <a
                    href={settings.socialLinks?.facebook || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 border border-stone-300 bg-white py-3 text-xs font-semibold tracking-[0.12em] text-obsidian uppercase hover:border-obsidian"
                  >
                    <Facebook className="h-4 w-4 text-gold-600" /> Facebook
                  </a>
                </div>
              </div>
            </div>

            <div className="border border-stone-200 bg-white p-6">
              <h2 className="font-display text-2xl font-bold uppercase text-obsidian">
                Physical Locations
              </h2>
              <div className="mt-4 space-y-5">
                {(settings.addresses || []).map((addr, i) => (
                  <div key={i} className="border-b border-stone-100 pb-4 last:border-0 last:pb-0">
                    <p className="text-sm font-bold text-obsidian">{addr.label}</p>
                    <p className="mt-1 flex items-start gap-2 text-xs text-stone-600">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />
                      {addr.street}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-stone-500">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-gold-600" />
                      {addr.hours}
                    </p>
                  </div>
                ))}
              </div>
              {settings.socialLinks?.maps && (
                <a
                  href={settings.socialLinks.maps}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-block text-xs font-semibold tracking-[0.12em] text-gold-700 uppercase underline underline-offset-4"
                >
                  View on Google Maps
                </a>
              )}
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7">
            <div className="border border-stone-200 bg-white p-6 sm:p-9">
              <h2 className="font-display text-2xl font-bold uppercase text-obsidian">
                Send Us a Message
              </h2>

              {sent ? (
                <div className="mt-8 border border-olive/30 bg-olive/5 p-8 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-olive" />
                  <h3 className="mt-3 font-display text-2xl font-bold uppercase text-obsidian">
                    Message Received
                  </h3>
                  <p className="mt-2 text-sm text-stone-600">
                    Our store team in Jijel will reach out to you shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-6 border border-obsidian px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em]"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                    value={form.website || ''}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                  />
                  {error && (
                    <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {error}
                    </p>
                  )}

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-stone-700">
                        Your Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Full name"
                        className="mt-1.5 w-full border border-stone-300 px-3.5 py-3 text-sm focus:border-gold-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-stone-700">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="0550 12 34 56"
                        className="mt-1.5 w-full border border-stone-300 px-3.5 py-3 text-sm focus:border-gold-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-stone-700">
                        Email (Optional)
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="you@example.com"
                        className="mt-1.5 w-full border border-stone-300 px-3.5 py-3 text-sm focus:border-gold-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-stone-700">
                        Subject
                      </label>
                      <select
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        className="mt-1.5 w-full border border-stone-300 bg-white px-3.5 py-3 text-sm focus:border-gold-500 focus:outline-hidden"
                      >
                        <option>Product Availability / Sizing</option>
                        <option>Order Follow-Up</option>
                        <option>Delivery Across Wilayas</option>
                        <option>Exchange & Returns</option>
                        <option>Other Inquiry</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-stone-700">
                      Message *
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="How can we help you today?"
                      className="mt-1.5 w-full border border-stone-300 px-3.5 py-3 text-sm focus:border-gold-500 focus:outline-hidden"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 bg-obsidian py-3.5 text-xs font-bold tracking-[0.16em] text-ivory uppercase transition hover:bg-gold-600 disabled:opacity-60 sm:w-auto sm:px-10"
                  >
                    <Send className="h-4 w-4 text-gold-400" />
                    {submitting ? 'Sending…' : 'Send Message'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
