import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("medistore_user");
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem("medistore_token") || null);
  const [cart, setCart] = useState(() => {
    const stored = localStorage.getItem("medistore_cart");
    return stored ? JSON.parse(stored) : [];
  });

  // Persist cart
  useEffect(() => {
    localStorage.setItem("medistore_cart", JSON.stringify(cart));
  }, [cart]);

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem("medistore_user", JSON.stringify(userData));
    localStorage.setItem("medistore_token", authToken);
    if (userData.role === "admin") {
      localStorage.setItem("medistore_admin_token", authToken);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("medistore_user");
    localStorage.removeItem("medistore_token");
    localStorage.removeItem("medistore_admin_token");
  };

  // Cart operations
  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.productId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  const updateQuantity = (productId, qty) => {
    if (qty < 1) return removeFromCart(productId);
    setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: qty } : i)));
  };

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const authAxios = axios.create({ baseURL: "http://localhost:5000" });
  authAxios.interceptors.request.use((config) => {
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  return (
    <AuthContext.Provider
      value={{
        user, token, login, logout,
        cart, addToCart, removeFromCart, updateQuantity, clearCart,
        cartTotal, cartCount, authAxios,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
