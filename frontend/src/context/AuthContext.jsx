import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios";
import { API_BASE } from "../utils/api.jsx";

const AuthContext = createContext();

function decodeJwtSegment(segment) {
  const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  if (typeof TextDecoder !== "undefined") {
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  return JSON.parse(binary);
}

/**
 * Checks that a token has valid 3-part JWT structure (rejects fake/offline base64 tokens).
 */
export const hasJwtFormat = (tok) => {
  if (!tok || typeof tok !== "string") return false;
  const parts = tok.trim().split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return false;
  try {
    const header = decodeJwtSegment(parts[0]);
    const payload = decodeJwtSegment(parts[1]);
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
    const payload = decodeJwtSegment(tok.trim().split(".")[1]);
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

function readInitialSession() {
  const storedToken = localStorage.getItem("medistore_token");
  const storedUser = readStoredJson("medistore_user", null);
  const validToken = Boolean(storedToken && hasJwtFormat(storedToken));
  const validUser = Boolean(storedUser && (storedUser.id || storedUser._id));

  if (validToken && validUser) {
    return { token: storedToken, user: storedUser };
  }

  if (storedToken || storedUser) {
    localStorage.removeItem("medistore_user");
    localStorage.removeItem("medistore_token");
    localStorage.removeItem("medistore_admin_token");
  }
  return { token: null, user: null };
}

function getCartKey(userObj) {
  const uid = userObj?.id || userObj?._id;
  return uid ? `medistore_cart_${uid}` : "medistore_cart";
}

export const AuthProvider = ({ children }) => {
  const [initialSession] = useState(() => readInitialSession());
  const [token, setToken] = useState(initialSession.token);
  const [user, setUser] = useState(initialSession.user);
  const [cart, setCart] = useState(() => {
    const key = getCartKey(initialSession.user);
    const scoped = readStoredJson(key, null);
    if (Array.isArray(scoped)) return scoped;
    return readStoredJson("medistore_cart", []);
  });

  // Track the token already verified in this session to avoid redundant /api/auth/me calls
  const lastVerifiedTokenRef = useRef(null);

  // Persist cart scoped to the active user (or guest)
  useEffect(() => {
    localStorage.setItem(getCartKey(user), JSON.stringify(cart));
  }, [cart, user]);

  const login = useCallback((userData, authToken) => {
    const jwtValid = hasJwtFormat(authToken);
    const hasUser = Boolean(userData && (userData.id || userData._id));
    if (!hasUser || !jwtValid) {
      console.info("[MediStore Auth] login() rejected", { hasUser, jwtValid });
      return false;
    }
    const normalizedUser = {
      ...userData,
      id: userData.id || userData._id,
    };
    lastVerifiedTokenRef.current = authToken;
    localStorage.setItem("medistore_user", JSON.stringify(normalizedUser));
    localStorage.setItem("medistore_token", authToken);
    if (normalizedUser.role === "admin") {
      localStorage.setItem("medistore_admin_token", authToken);
    } else {
      localStorage.removeItem("medistore_admin_token");
    }
    setUser(normalizedUser);
    setToken(authToken);
    const savedUserCart = readStoredJson(getCartKey(normalizedUser), null);
    if (Array.isArray(savedUserCart)) {
      setCart(savedUserCart);
    } else {
      const guestCart = readStoredJson("medistore_cart", []);
      setCart(guestCart);
    }

    console.info("[MediStore Auth] login() persisted", {
      hasUser: true,
      jwtValid: true,
      tokenStoredInLocalStorage: Boolean(localStorage.getItem("medistore_token")),
      userStoredInLocalStorage: Boolean(localStorage.getItem("medistore_user")),
    });
    return true;
  }, []);

  const logout = useCallback(() => {
    lastVerifiedTokenRef.current = null;
    setUser(null);
    setToken(null);
    setCart([]);
    localStorage.removeItem("medistore_user");
    localStorage.removeItem("medistore_token");
    localStorage.removeItem("medistore_admin_token");
    localStorage.removeItem("medistore_cart");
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
        const userFound = Boolean(rawUser && (rawUser.id || rawUser._id));
        console.info("[MediStore Auth] /api/auth/me", {
          status: res.status,
          userPopulated: userFound,
        });
        if (!cancelled && userFound) {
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
        console.info("[MediStore Auth] /api/auth/me error", {
          status: status || "NETWORK_ERROR",
        });
        // Logout only on confirmed 401 invalid/expired token; keep session on transient errors
        if (!cancelled && status === 401) {
          logout();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  // Cart operations
  const addToCart = useCallback((product, qty = 1) => {
    const increment = Math.max(1, Math.floor(Number(qty) || 1));
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.productId
            ? { ...i, quantity: i.quantity + increment }
            : i
        );
      }
      return [...prev, { ...product, quantity: increment }];
    });
  }, []);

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

  useEffect(() => {
    console.info("[MediStore Auth] state", {
      userPopulated: Boolean(user),
      tokenStored: Boolean(token),
      isAuthenticated,
    });
  }, [user, token, isAuthenticated]);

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
