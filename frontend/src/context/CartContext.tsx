"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode
} from "react";

export type CartProduct = {
  _id: string;
  name: string;
  category: string;
  price: number;
  originalPrice: number;
  image: string;
  emoji: string;
  stock: number;
};

export type CartItem = CartProduct & {
  quantity: number;
};

type CartContextType = {
  items: CartItem[];
  ready: boolean;
  addToCart: (product: CartProduct, quantity?: number) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
  originalTotal: number;
  totalSavings: number;
};

const STORAGE_KEY = "nexora-cart-v1";

const CartContext = createContext<CartContextType | undefined>(
  undefined
);

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;

  const item = value as CartItem;

  return (
    typeof item._id === "string" &&
    typeof item.name === "string" &&
    typeof item.category === "string" &&
    typeof item.image === "string" &&
    typeof item.emoji === "string" &&
    Number.isFinite(item.price) &&
    item.price >= 0 &&
    Number.isFinite(item.originalPrice) &&
    item.originalPrice >= 0 &&
    Number.isInteger(item.stock) &&
    item.stock > 0 &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    item.quantity <= item.stock
  );
}

export function CartProvider({
  children
}: {
  children: ReactNode;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    function restoreCart() {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);

        if (stored) {
          const parsed: unknown = JSON.parse(stored);

          if (Array.isArray(parsed)) {
            const valid = parsed.filter(isCartItem);

            const unique = valid.filter(
              (item, index, all) =>
                all.findIndex(p => p._id === item._id) === index
            );

            setItems(unique);
          }
        }
      } catch {
        console.warn("Unable to restore shopping cart.");
      } finally {
        setReady(true);
      }
    }

    restoreCart();
  }, []);

  useEffect(() => {
    if (!ready) return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(items)
      );
    } catch {
      console.warn("Unable to save shopping cart.");
    }
  }, [items, ready]);

  const addToCart = useCallback(
    (product: CartProduct, quantity = 1) => {
      if (
        !ready ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        !Number.isInteger(product.stock) ||
        product.stock < 1
      ) {
        return;
      }

      setItems(previous => {
        const existing = previous.find(
          item => item._id === product._id
        );

        if (existing) {
          return previous.map(item =>
            item._id === product._id
              ? {
                  ...product,
                  quantity: Math.min(
                    item.quantity + quantity,
                    product.stock
                  )
                }
              : item
          );
        }

        return [
          ...previous,
          {
            ...product,
            quantity: Math.min(quantity, product.stock)
          }
        ];
      });
    },
    [ready]
  );

  const removeFromCart = useCallback((id: string) => {
    setItems(previous =>
      previous.filter(item => item._id !== id)
    );
  }, []);

  const updateQuantity = useCallback(
    (id: string, quantity: number) => {
      if (!Number.isInteger(quantity)) return;

      setItems(previous =>
        previous.map(item =>
          item._id === id
            ? {
                ...item,
                quantity: Math.max(
                  1,
                  Math.min(quantity, item.stock)
                )
              }
            : item
        )
      );
    },
    []
  );

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const originalTotal = items.reduce(
    (total, item) =>
      total +
      Math.max(item.originalPrice, item.price) *
        item.quantity,
    0
  );

  const totalSavings = originalTotal - subtotal;

  return (
    <CartContext.Provider
      value={{
        items,
        ready,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        subtotal,
        originalTotal,
        totalSavings
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used inside CartProvider"
    );
  }

  return context;
}
