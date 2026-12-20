import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '@/api/client';

const StoreContext = createContext(null);

const DEFAULT_SETTINGS = {
  storeName: 'Power Jeans',
  tagline: 'Vente de vêtements pour homme',
  logoUrl: '/images/power-logo.jpg',
  phone: '+213 550 18 18 18',
  whatsapp: '+213 550 18 18 18',
  email: 'contact@powerjeans.dz',
  defaultWilaya: 'Jijel',
  deliveryNote: 'Fast 24h delivery across Jijel · Nationwide shipping available.',
  announcementText: 'POWER #3 · Free delivery on orders over 15 000 DA · Livraison 69 Wilayas',
  deliveryFeeHome: 400,
  deliveryFeeOffice: 250,
  freeDeliveryThreshold: 15000,
  addresses: [
    {
      label: 'Power Jeans #1 — Centre Ville',
      street: 'Centre ville de Jijel (BNA)',
      hours: '09:30 – 22:00 (Daily)',
      mapsUrl: 'https://maps.app.goo.gl/oUCxbJiWYfwXz3An6',
    },
    {
      label: 'Power Jeans #2–3 — Flagship',
      street: 'En face Ooredoo Jijel',
      hours: '09:30 – 22:30 (Daily)',
      mapsUrl: 'https://maps.app.goo.gl/oUCxbJiWYfwXz3An6',
    },
  ],
  socialLinks: {
    instagram: 'https://www.instagram.com/power__jeans/',
    instagramHandle: '@power__jeans',
    facebook: 'https://www.facebook.com/search/top?q=Power%20Jeans',
    maps: 'https://maps.app.goo.gl/oUCxbJiWYfwXz3An6',
  },
  communes: [],
  heroBanners: [],
  promoBanner: null,
};

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(null);

  const loadStoreData = useCallback(async () => {
    try {
      setApiError(null);
      const [settingsRes, categoriesRes] = await Promise.all([
        api.getSettings(),
        api.getCategories(),
      ]);
      if (settingsRes?.data) {
        setSettings((prev) => ({ ...prev, ...settingsRes.data }));
      }
      if (Array.isArray(categoriesRes?.data)) {
        setCategories(categoriesRes.data);
      }
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStoreData();
  }, [loadStoreData]);

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        loading,
        apiError,
        refreshStore: loadStoreData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
