import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const BasketContext = createContext(null);

export function BasketProvider({ children }) {
  const [items, setItems] = useState([]);

  const addItem = useCallback((product, quantity) => {
    const qty = Number(quantity);
    if (!qty || qty <= 0) return;
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          unit: product.unit,
          unitPrice: Number(product.price),
          quantity: qty,
          sellerId: product.seller.id,
          sellerName: product.seller.businessName || product.seller.fullName,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    const qty = Number(quantity);
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: qty > 0 ? qty : 1 } : i))
    );
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearSellerGroup = useCallback((sellerId) => {
    setItems((prev) => prev.filter((i) => i.sellerId !== sellerId));
  }, []);

  const groupedBySeller = useMemo(() => {
    const groups = new Map();
    for (const item of items) {
      if (!groups.has(item.sellerId)) {
        groups.set(item.sellerId, { sellerId: item.sellerId, sellerName: item.sellerName, items: [], subtotal: 0 });
      }
      const grp = groups.get(item.sellerId);
      grp.items.push(item);
      grp.subtotal += item.unitPrice * item.quantity;
    }
    return Array.from(groups.values());
  }, [items]);

  return (
    <BasketContext.Provider
      value={{ items, groupedBySeller, addItem, updateQuantity, removeItem, clearSellerGroup }}
    >
      {children}
    </BasketContext.Provider>
  );
}

export function useBasket() {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error('useBasket must be used inside BasketProvider');
  return ctx;
}
