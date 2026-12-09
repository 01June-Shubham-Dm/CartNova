'use client';

import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  useState,
  ReactNode,
} from 'react';
import { CartItem, Product, Toast } from '@/lib/types';
import { calculateCartSummary } from '@/lib/utils';

interface CartState {
  items: CartItem[];
  toasts: Toast[];
}

type CartAction =
  | { type: 'ADD_ITEM'; product: Product; quantity: number }
  | { type: 'REMOVE_ITEM'; productId: string }
  | { type: 'UPDATE_QUANTITY'; productId: string; quantity: number }
  | { type: 'CLEAR_CART' }
  | { type: 'LOAD_CART'; items: CartItem[] }
  | { type: 'ADD_TOAST'; toast: Toast }
  | { type: 'REMOVE_TOAST'; id: string };

interface CartContextType {
  items: CartItem[];
  toasts: Toast[];
  isHydrated: boolean;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  addToast: (message: string, type?: Toast['type']) => void;
  removeToast: (id: string) => void;
  itemCount: number;
  originalSubtotal: number;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD_ITEM': {
      const cleanQty = Math.floor(Number(action.quantity));
      if (!Number.isFinite(cleanQty) || cleanQty <= 0) return state;
      const existingIndex = state.items.findIndex(
        (item) => item.product.id === action.product.id
      );
      if (existingIndex >= 0) {
        const newItems = [...state.items];
        const maxStock = Math.max(1, newItems[existingIndex].product.stock);
        const newQty = Math.min(
          newItems[existingIndex].quantity + cleanQty,
          maxStock
        );
        newItems[existingIndex] = {
          ...newItems[existingIndex],
          product: action.product,
          quantity: newQty,
        };
        return { ...state, items: newItems };
      }
      const clampedQty = Math.min(cleanQty, Math.max(1, action.product.stock));
      return {
        ...state,
        items: [...state.items, { product: action.product, quantity: clampedQty }],
      };
    }
    case 'REMOVE_ITEM':
      return {
        ...state,
        items: state.items.filter((item) => item.product.id !== action.productId),
      };
    case 'UPDATE_QUANTITY': {
      const cleanQty = Math.floor(Number(action.quantity));
      if (!Number.isFinite(cleanQty) || cleanQty <= 0) {
        return {
          ...state,
          items: state.items.filter((item) => item.product.id !== action.productId),
        };
      }
      return {
        ...state,
        items: state.items.map((item) =>
          item.product.id === action.productId
            ? {
                ...item,
                quantity: Math.min(cleanQty, Math.max(1, item.product.stock)),
              }
            : item
        ),
      };
    }
    case 'CLEAR_CART':
      return { ...state, items: [] };
    case 'LOAD_CART': {
      const safeItems = action.items.filter(
        (item) =>
          item &&
          item.product &&
          typeof item.product.id === 'string' &&
          Number.isFinite(Number(item.quantity)) &&
          Math.floor(Number(item.quantity)) > 0
      );
      return { ...state, items: safeItems };
    }
    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts, action.toast] };
    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
    default:
      return state;
  }
}

const CART_STORAGE_KEY = 'cartnova-cart-v1';

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { items: [], toasts: [] });
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          dispatch({ type: 'LOAD_CART', items: parsed });
        }
      }
    } catch {
      // Ignore corrupted localStorage
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.items));
    } catch {
      // Ignore storage quota errors
    }
  }, [state.items, isHydrated]);

  const removeToast = useCallback((id: string) => {
    dispatch({ type: 'REMOVE_TOAST', id });
  }, []);

  const addToast = useCallback((message: string, type: Toast['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    dispatch({ type: 'ADD_TOAST', toast: { id, message, type } });
    setTimeout(() => dispatch({ type: 'REMOVE_TOAST', id }), 3500);
  }, []);

  const addItem = useCallback(
    (product: Product, quantity = 1) => {
      const cleanQty = Math.floor(Number(quantity));
      if (!Number.isFinite(cleanQty) || cleanQty <= 0) return;
      if (product.stock <= 0) {
        addToast('This product is currently out of stock.', 'error');
        return;
      }
      dispatch({ type: 'ADD_ITEM', product, quantity: cleanQty });
      addToast(`${product.name} added to cart`, 'success');
    },
    [addToast]
  );

  const removeItem = useCallback(
    (productId: string) => {
      dispatch({ type: 'REMOVE_ITEM', productId });
      addToast('Item removed from cart', 'info');
    },
    [addToast]
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    dispatch({ type: 'UPDATE_QUANTITY', productId, quantity });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: 'CLEAR_CART' });
  }, []);

  const summary = calculateCartSummary(state.items);

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        toasts: state.toasts,
        isHydrated,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        addToast,
        removeToast,
        ...summary,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextType {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
