import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import axios from "axios";
import { API_BASE } from "../utils/api.jsx";

const AuthContext = createContext();

/**
 * Checks that a token is a structurally valid 3-part JWT and not expired.
 */
export const isValidJwt = (tok) => {
  if (!tok || typeof tok !== "string") return false;
  const parts = tok.split(".");
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (payload.exp && payload.exp * 1000 <= Date.now()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

function readStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
}

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    const stored = localStorage.getItem("medistore_token");
    if (stored && isValidJwt(stored)) {
      return stored;
    }
    if (stored) {
      localStorage.removeItem("medistore_user");
      localStorage.removeItem("medistore_token");
      localStorage.removeItem("medistore_admin_token");
    }
    return null;
  });

  const [user, setUser] = useState(() => {
    const storedToken = localStorage.getItem("medistore_token");
    if (!storedToken || !isValidJwt(storedToken)) {
      return null;
    }
    return readStoredJson("medistore_user", null);
  });

  const [cart, setCart] = useState(() => readStoredJson("medistore_cart", []));

  // Persist cart
  useEffect(() => {
    localStorage.setItem("medistore_cart", JSON.stringify(cart));
  }, [cart]);

  const login = useCallback((userData, authToken) => {
    if (!userData || !isValidJwt(authToken)) {
      return false;
    }
    setUser(userData);
    setToken(authToken);
    localStorage.setItem("medistore_user", JSON.stringify(userData));
    localStorage.setItem("medistore_token", authToken);
    if (userData.role === "admin") {
      localStorage.setItem("medistore_admin_token", authToken);
    } else {
      localStorage.removeItem("medistore_admin_token");
    }
    return true;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("medistore_user");
    localStorage.removeItem("medistore_token");
    localStorage.removeItem("medistore_admin_token");
  }, []);

  // Validate stored token against backend on startup / token change
  useEffect(() => {
    if (!token) return;
    if (!isValidJwt(token)) {
      logout();
      return;
    }

    let cancelled = false;
    axios
      .get(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000,
      })
      .then((res) => {
        if (!cancelled && res.data && (res.data.id || res.data._id)) {
          const normalizedUser = {
            ...res.data,
            id: res.data.id || res.data._id,
          };
          setUser(normalizedUser);
          localStorage.setItem("medistore_user", JSON.stringify(normalizedUser));
        }
      })
      .catch((err) => {
        const status = err.response?.status;
        if (!cancelled && (status === 401 || status === 403 || status === 404)) {
          logout();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, logout]);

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

  const clearCart = useCallback(() => setCart([]), []);

  const cartTotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const authAxios = useMemo(() => {
    const instance = axios.create({ baseURL: API_BASE });
    instance.interceptors.request.use((config) => {
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
    instance.interceptors.response.use(
      (res) => res,
      (err) => {
        if (err.response?.status === 401) {
          logout();
        }
        return Promise.reject(err);
      }
    );
    return instance;
  }, [token, logout]);

  return (
    <AuthContext.Provider
      value={{
        user, token, login, logout, isValidJwt,
        cart, addToCart, removeFromCart, updateQuantity, clearCart,
        cartTotal, cartCount, authAxios,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
