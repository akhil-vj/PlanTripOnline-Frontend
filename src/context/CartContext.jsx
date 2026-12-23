import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const CART_STORAGE_KEY = 'plantrip_booking_cart_v1';

function loadStoredCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadStoredCart);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === CART_STORAGE_KEY) {
        setItems(loadStoredCart());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addOrUpdateItem = useCallback((item) => {
    const id = item.cartItemId || `${item.type || 'trip'}-${item.itemSlug || Date.now()}-${Date.now()}`;
    const nextItem = {
      ...item,
      cartItemId: id,
      updatedAt: Date.now(),
    };
    setItems(prev => {
      const idx = prev.findIndex(x => x.cartItemId === id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = nextItem;
        return copy;
      }
      return [...prev, nextItem];
    });
    return nextItem;
  }, []);

  const removeItem = useCallback((cartItemId) => {
    setItems(prev => prev.filter(x => x.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);
  const toggleCart = useCallback(() => setIsOpen(prev => !prev), []);

  return (
    <CartContext.Provider
      value={{
        items,
        count: items.length,
        isOpen,
        openCart,
        closeCart,
        toggleCart,
        addOrUpdateItem,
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
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
