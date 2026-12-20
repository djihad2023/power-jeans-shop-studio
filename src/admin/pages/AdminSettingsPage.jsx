import React, { useState, useEffect } from 'react';
import { Save, Plus, Trash2, Upload, Loader2, Shield } from 'lucide-react';
import { api, resolveAssetUrl } from '@/api/client';
import { useToast } from '../../context/ToastContext';
import { useStore } from '../../context/StoreContext';

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const { refreshStore } = useStore();

  const [tab, setTab] = useState('general');
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await api.getSettings();
        setSettings(res.data);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [showToast]);

  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await api.updateSettings(settings);
      setSettings(res.data);
      refreshStore();
      showToast('Store settings saved & published!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBannerUpload = async (file, onUrl) => {
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.uploadBannerImage(fd);
      onUrl(res.url);
      showToast('Banner image uploaded!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirm) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    try {
      setSavingPwd(true);
      await api.changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirm: '' });
      showToast('Admin password updated successfully!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading || !settings) {
    return <p className="text-sm text-slate-500">Loading store settings…</p>;
  }

  const tabs = [
    { id: 'general', label: 'Store & Social Links' },
    { id: 'delivery', label: 'Delivery Fees & Communes' },
    { id: 'banners', label: 'Promotional Banners' },
    { id: 'security', label: 'Security' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Store Settings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure store identity, Jijel delivery fees & communes, social links, and homepage banners.
          </p>
        </div>
        {tab !== 'security' && (
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 text-amber-400" />}
            Save Changes
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === t.id
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* General & Social */}
      {tab === 'general' && (
        <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Store Name</label>
              <input
                type="text"
                value={settings.storeName || ''}
                onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Tagline</label>
              <input
                type="text"
                value={settings.tagline || ''}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
              <input
                type="text"
                value={settings.phone || ''}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                value={settings.email || ''}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Top Announcement Bar Text</label>
            <input
              type="text"
              value={settings.announcementText || ''}
              onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-sm font-bold text-slate-900">Social Media & Maps Links</h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Instagram URL</label>
                <input
                  type="url"
                  value={settings.socialLinks?.instagram || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      socialLinks: { ...settings.socialLinks, instagram: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Instagram Handle</label>
                <input
                  type="text"
                  value={settings.socialLinks?.instagramHandle || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      socialLinks: { ...settings.socialLinks, instagramHandle: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Facebook URL</label>
                <input
                  type="url"
                  value={settings.socialLinks?.facebook || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      socialLinks: { ...settings.socialLinks, facebook: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Google Maps URL</label>
                <input
                  type="url"
                  value={settings.socialLinks?.maps || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      socialLinks: { ...settings.socialLinks, maps: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Physical Store Addresses</h3>
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    addresses: [
                      ...(settings.addresses || []),
                      { label: 'New Branch', street: '', hours: '09:30 – 22:00', mapsUrl: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add Location
              </button>
            </div>
            <div className="mt-3 space-y-3">
              {(settings.addresses || []).map((addr, idx) => (
                <div key={idx} className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
                  <input
                    type="text"
                    value={addr.label}
                    onChange={(e) => {
                      const next = [...settings.addresses];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setSettings({ ...settings, addresses: next });
                    }}
                    placeholder="Branch label"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={addr.street}
                    onChange={(e) => {
                      const next = [...settings.addresses];
                      next[idx] = { ...next[idx], street: e.target.value };
                      setSettings({ ...settings, addresses: next });
                    }}
                    placeholder="Street address"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={addr.hours}
                      onChange={(e) => {
                        const next = [...settings.addresses];
                        next[idx] = { ...next[idx], hours: e.target.value };
                        setSettings({ ...settings, addresses: next });
                      }}
                      placeholder="Opening hours"
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          addresses: settings.addresses.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Delivery Fees & Communes */}
      {tab === 'delivery' && (
        <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Default Home Delivery Fee (DA)
              </label>
              <input
                type="number"
                min="0"
                value={settings.deliveryFeeHome ?? 0}
                onChange={(e) => setSettings({ ...settings, deliveryFeeHome: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Default Office / Pickup Fee (DA)
              </label>
              <input
                type="number"
                min="0"
                value={settings.deliveryFeeOffice ?? 0}
                onChange={(e) => setSettings({ ...settings, deliveryFeeOffice: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Free Delivery Threshold (DA, 0 = off)
              </label>
              <input
                type="number"
                min="0"
                value={settings.freeDeliveryThreshold ?? 0}
                onChange={(e) =>
                  setSettings({ ...settings, freeDeliveryThreshold: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Delivery Availability by Commune ({settings.defaultWilaya || 'Jijel'})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    communes: [
                      ...(settings.communes || []),
                      { name: 'New Commune', homeAvailable: true, officeAvailable: false, homeFee: 400, officeFee: 250 },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add Commune
              </button>
            </div>

            <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="bg-slate-50 font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Commune</th>
                    <th className="px-3 py-2.5">Home Delivery</th>
                    <th className="px-3 py-2.5">Home Fee (DA)</th>
                    <th className="px-3 py-2.5">Pickup Point</th>
                    <th className="px-3 py-2.5">Pickup Fee (DA)</th>
                    <th className="px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(settings.communes || []).map((c, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={c.name}
                          onChange={(e) => {
                            const next = [...settings.communes];
                            next[idx] = { ...next[idx], name: e.target.value };
                            setSettings({ ...settings, communes: next });
                          }}
                          className="w-full rounded-sm border border-slate-200 px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={c.homeAvailable !== false}
                          onChange={(e) => {
                            const next = [...settings.communes];
                            next[idx] = { ...next[idx], homeAvailable: e.target.checked };
                            setSettings({ ...settings, communes: next });
                          }}
                          className="h-4 w-4 accent-slate-900"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min="0"
                          value={c.homeFee ?? ''}
                          placeholder="Default"
                          onChange={(e) => {
                            const next = [...settings.communes];
                            next[idx] = {
                              ...next[idx],
                              homeFee: e.target.value === '' ? null : Number(e.target.value),
                            };
                            setSettings({ ...settings, communes: next });
                          }}
                          className="w-24 rounded-sm border border-slate-200 px-2 py-1 text-xs tabular-nums"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={c.officeAvailable !== false}
                          onChange={(e) => {
                            const next = [...settings.communes];
                            next[idx] = { ...next[idx], officeAvailable: e.target.checked };
                            setSettings({ ...settings, communes: next });
                          }}
                          className="h-4 w-4 accent-slate-900"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min="0"
                          value={c.officeFee ?? ''}
                          placeholder="Default"
                          onChange={(e) => {
                            const next = [...settings.communes];
                            next[idx] = {
                              ...next[idx],
                              officeFee: e.target.value === '' ? null : Number(e.target.value),
                            };
                            setSettings({ ...settings, communes: next });
                          }}
                          className="w-24 rounded-sm border border-slate-200 px-2 py-1 text-xs tabular-nums"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              communes: settings.communes.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Promotional Banners */}
      {tab === 'banners' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Homepage Hero Slides</h3>
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    heroBanners: [
                      ...(settings.heroBanners || []),
                      {
                        eyebrow: 'NEW DROP',
                        title: 'NEW COLLECTION',
                        subtitle: '',
                        ctaLabel: 'Shop Now',
                        ctaLink: '/shop',
                        image: '/uploads/seed/hero-outerwear.jpg',
                        isActive: true,
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> Add Slide
              </button>
            </div>

            {(settings.heroBanners || []).map((slide, idx) => (
              <div key={idx} className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 md:grid-cols-12">
                <div className="md:col-span-3 space-y-2">
                  <img
                    src={resolveAssetUrl(slide.image)}
                    alt={slide.title}
                    className="aspect-video w-full rounded-sm object-cover bg-slate-200"
                  />
                  <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-slate-300 bg-white py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" /> Change Image
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) =>
                        handleBannerUpload(e.target.files?.[0], (url) => {
                          const next = [...settings.heroBanners];
                          next[idx] = { ...next[idx], image: url };
                          setSettings({ ...settings, heroBanners: next });
                        })
                      }
                    />
                  </label>
                </div>
                <div className="md:col-span-9 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={slide.eyebrow || ''}
                    placeholder="Eyebrow"
                    onChange={(e) => {
                      const next = [...settings.heroBanners];
                      next[idx] = { ...next[idx], eyebrow: e.target.value };
                      setSettings({ ...settings, heroBanners: next });
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={slide.title}
                    placeholder="Headline"
                    onChange={(e) => {
                      const next = [...settings.heroBanners];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setSettings({ ...settings, heroBanners: next });
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={slide.subtitle || ''}
                    placeholder="Subtitle"
                    onChange={(e) => {
                      const next = [...settings.heroBanners];
                      next[idx] = { ...next[idx], subtitle: e.target.value };
                      setSettings({ ...settings, heroBanners: next });
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={slide.ctaLabel || ''}
                    placeholder="Button text"
                    onChange={(e) => {
                      const next = [...settings.heroBanners];
                      next[idx] = { ...next[idx], ctaLabel: e.target.value };
                      setSettings({ ...settings, heroBanners: next });
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={slide.ctaLink || ''}
                      placeholder="/shop"
                      onChange={(e) => {
                        const next = [...settings.heroBanners];
                        next[idx] = { ...next[idx], ctaLink: e.target.value };
                        setSettings({ ...settings, heroBanners: next });
                      }}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                    <label className="flex items-center gap-1 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={slide.isActive !== false}
                        onChange={(e) => {
                          const next = [...settings.heroBanners];
                          next[idx] = { ...next[idx], isActive: e.target.checked };
                          setSettings({ ...settings, heroBanners: next });
                        }}
                      />
                      On
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          heroBanners: settings.heroBanners.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded-sm border border-rose-200 bg-rose-50 p-2 text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Mid-Page Promotional Banner</h3>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={settings.promoBanner?.isActive !== false}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      promoBanner: { ...settings.promoBanner, isActive: e.target.checked },
                    })
                  }
                />
                Visible
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Eyebrow"
                value={settings.promoBanner?.eyebrow || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    promoBanner: { ...settings.promoBanner, eyebrow: e.target.value },
                  })
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Title"
                value={settings.promoBanner?.title || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    promoBanner: { ...settings.promoBanner, title: e.target.value },
                  })
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Subtitle"
                value={settings.promoBanner?.subtitle || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    promoBanner: { ...settings.promoBanner, subtitle: e.target.value },
                  })
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
              />
            </div>
          </div>
        </div>
      )}

      {/* Security */}
      {tab === 'security' && (
        <form
          onSubmit={handlePasswordChange}
          className="max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center gap-2 text-slate-900">
            <Shield className="h-5 w-5 text-amber-600" />
            <h3 className="text-base font-bold">Change Admin Password</h3>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Current Password</label>
            <input
              type="password"
              required
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">New Password (min 8 chars)</label>
            <input
              type="password"
              required
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Confirm New Password</label>
            <input
              type="password"
              required
              value={pwdForm.confirm}
              onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingPwd}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {savingPwd && <Loader2 className="h-4 w-4 animate-spin" />}
            Update Password
          </button>
        </form>
      )}
    </div>
  );
}
