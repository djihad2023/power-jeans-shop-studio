import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { getEffectivePrice } from '../utils/format';

const CartContext = createContext(null);
const CART_KEY = 'pj_cart_v1';

function buildCartKey(productId, selectedSize = '', selectedColor = '') {
  return `${productId}__${selectedSize}__${selectedColor}`;
}

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setItems(loadInitialCart());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items, loaded]);

  const addItem = useCallback((product, quantity = 1, selectedSize = '', selectedColor = '') => {
    if (!product || product.stock <= 0 || !product.isActive) return false;

    const unitPrice = getEffectivePrice(product);
    const key = buildCartKey(product._id, selectedSize, selectedColor);

    setItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.key === key);
      if (existingIdx !== -1) {
        const next = [...prev];
        const current = next[existingIdx];
        next[existingIdx] = {
          ...current,
          unitPrice,
          stock: product.stock,
          quantity: Math.min(product.stock, current.quantity + quantity),
        };
        return next;
      }
      return [
        ...prev,
        {
          key,
          productId: product._id,
          slug: product.slug,
          name: product.name,
          image: product.images?.[0] || '',
          unitPrice,
          regularPrice: product.price,
          isOnSale: Boolean(product.isOnSale && product.salePrice),
          stock: product.stock,
          selectedSize,
          selectedColor,
          quantity: Math.min(product.stock, Math.max(1, quantity)),
        },
      ];
    });

    return true;
  }, []);

  const updateQuantity = useCallback((key, nextQty) => {
    setItems((prev) => {
      if (nextQty <= 0) {
        return prev.filter((i) => i.key !== key);
      }
      return prev.map((i) => {
        if (i.key !== key) return i;
        const maxAllowed = i.stock > 0 ? i.stock : 20;
        return { ...i, quantity: Math.min(maxAllowed, Math.max(1, nextQty)) };
      });
    });
  }, []);

  const removeItem = useCallback((key) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items]
  );

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
