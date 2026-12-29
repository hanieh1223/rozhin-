import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'rozhin-cart';
const MAX_ITEM_QUANTITY = 20;

function readStoredCart() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) return [];

    return saved
      .filter((item) =>
        item?.product?.id &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0,
      )
      .map((item) => ({
        ...item,
        quantity: Math.min(MAX_ITEM_QUANTITY, item.quantity),
      }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // The cart remains usable in memory if browser storage is unavailable.
    }
  }, [items]);

  function addToCart(product) {
    setItems((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) {
        return current.map((item) => (
          item.product.id === product.id
            ? {
                ...item,
                quantity: Math.min(MAX_ITEM_QUANTITY, item.quantity + 1),
              }
            : item
        ));
      }
      return [...current, { product, quantity: 1 }];
    });
  }

  function removeFromCart(productId) {
    setItems((current) => current.filter((item) => item.product.id !== productId));
  }

  function setQuantity(productId, requestedQuantity) {
    const quantity = Math.max(
      1,
      Math.min(MAX_ITEM_QUANTITY, Number(requestedQuantity) || 1),
    );
    setItems((current) => current.map((item) => (
      item.product.id === productId ? { ...item, quantity } : item
    )));
  }

  function clearCart() {
    setItems([]);
  }

  const value = useMemo(() => ({
    items,
    addToCart,
    removeFromCart,
    setQuantity,
    clearCart,
    count: items.reduce((total, item) => total + item.quantity, 0),
  }), [items]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
}
