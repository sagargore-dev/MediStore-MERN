import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios";
import { API_BASE } from "../utils/api.jsx";

const AuthContext = createContext();

/**
 * Checks that a token has valid 3-part JWT structure (rejects fake/offline base64 tokens).
 */
export const hasJwtFormat = (tok) => {
  if (!tok || typeof tok !== "string") return false;
  const parts = tok.split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return false;
  try {
    const decodePart = (segment) => {
      const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
      return JSON.parse(atob(padded));
    };
    const header = decodePart(parts[0]);
    const payload = decodePart(parts[1]);
    return Boolean(header && typeof header === "object" && payload && typeof payload === "object");
  } catch {
    return false;
  }
};

/**
 * Checks JWT structure and client-side expiration when exp is present.
 */
export const isValidJwt = (tok) => {
  if (!hasJwtFormat(tok)) return false;
  try {
    const base64 = tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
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
    if (stored && hasJwtFormat(stored)) {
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
    if (!storedToken || !hasJwtFormat(storedToken)) {
      return null;
    }
    const storedUser = readStoredJson("medistore_user", null);
    if (!storedUser) {
      localStorage.removeItem("medistore_token");
      localStorage.removeItem("medistore_admin_token");
      return null;
    }
    return storedUser;
  });

  const [cart, setCart] = useState(() => readStoredJson("medistore_cart", []));
  // Track the token already verified in this session to avoid redundant /api/auth/me calls
  const lastVerifiedTokenRef = useRef(null);

  // Persist cart
  useEffect(() => {
    localStorage.setItem("medistore_cart", JSON.stringify(cart));
  }, [cart]);

  const login = useCallback((userData, authToken) => {
    if (!userData || !(userData.id || userData._id) || !hasJwtFormat(authToken)) {
      return false;
    }
    const normalizedUser = {
      ...userData,
      id: userData.id || userData._id,
    };
    lastVerifiedTokenRef.current = authToken;
    setUser(normalizedUser);
    setToken(authToken);
    localStorage.setItem("medistore_user", JSON.stringify(normalizedUser));
    localStorage.setItem("medistore_token", authToken);
    if (normalizedUser.role === "admin") {
      localStorage.setItem("medistore_admin_token", authToken);
    } else {
      localStorage.removeItem("medistore_admin_token");
    }
    return true;
  }, []);

  const logout = useCallback(() => {
    lastVerifiedTokenRef.current = null;
    setUser(null);
    setToken(null);
    localStorage.removeItem("medistore_user");
    localStorage.removeItem("medistore_token");
    localStorage.removeItem("medistore_admin_token");
  }, []);

  // Validate restored token against backend on initial mount / page refresh
  useEffect(() => {
    if (!token) return;
    if (!hasJwtFormat(token)) {
      logout();
      return;
    }
    if (lastVerifiedTokenRef.current === token) {
      return;
    }

    let cancelled = false;
    axios
      .get(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000,
      })
      .then((res) => {
        const rawUser = res.data?.user || res.data;
        if (!cancelled && rawUser && (rawUser.id || rawUser._id)) {
          const normalizedUser = {
            ...rawUser,
            id: rawUser.id || rawUser._id,
          };
          lastVerifiedTokenRef.current = token;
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
  const isAuthenticated = Boolean(user && token && hasJwtFormat(token));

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
        user, token, isAuthenticated, login, logout, isValidJwt, hasJwtFormat,
        cart, addToCart, removeFromCart, updateQuantity, clearCart,
        cartTotal, cartCount, authAxios,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
