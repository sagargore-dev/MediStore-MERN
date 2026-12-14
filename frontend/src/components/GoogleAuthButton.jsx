import React, { useEffect, useRef, useState, useCallback } from "react";
import { Box, Button, Typography } from "@mui/material";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../utils/api.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { swSuccess, swError } from "../utils/swal.jsx";

let cachedBackendGoogleClientId = null;
let googleScriptPromise = null;

function loadGoogleIdentityScript() {
  if (typeof window === "undefined") return Promise.reject(new Error("Browser unavailable"));
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google));
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Sign-In script")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => {
      googleScriptPromise = null;
      reject(new Error("Failed to load Google Sign-In script"));
    };
    document.head.appendChild(script);
  });

  return googleScriptPromise;
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.96H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.27A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.27v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l4.01-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.63l4.01 3.1c.94-2.85 3.59-4.96 6.71-4.96Z"
      />
    </svg>
  );
}

/**
 * Google Sign-In / Sign-Up control backed by Google Identity Services and backend token verification.
 */
function sanitizeGoogleClientId(raw) {
  const val = String(raw || "").trim();
  if (!val || /^your_|placeholder|example/i.test(val)) return "";
  return val;
}

export default function GoogleAuthButton({ mode = "login", disabled = false }) {
  const envClientId = sanitizeGoogleClientId(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const [clientId, setClientId] = useState(envClientId || cachedBackendGoogleClientId || "");
  const [configLoaded, setConfigLoaded] = useState(Boolean(envClientId || cachedBackendGoogleClientId !== null));
  const [gisReady, setGisReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const wrapperRef = useRef(null);
  const buttonContainerRef = useRef(null);
  const navigate = useNavigate();
  const { login, hasJwtFormat } = useAuth();

  const handleGoogleCredential = useCallback(
    async (response) => {
      const credential = response?.credential;
      if (!credential) {
        swError("Google Sign-In Failed", "No credential token received from Google.");
        return;
      }
      setSubmitting(true);
      try {
        const res = await axios.post(
          `${API_BASE}/api/auth/google`,
          { credential },
          { timeout: 60000 }
        );
        const userData = res.data?.user;
        const authToken = res.data?.token;
        if (!userData || !(userData.id || userData._id) || !hasJwtFormat(authToken) || !login(userData, authToken)) {
          swError("Google Sign-In Failed", "Received an invalid authentication response from the server.");
          return;
        }
        await swSuccess(
          res.data?.isNewUser
            ? `Welcome to MediStore, ${userData.name}!`
            : `Welcome back, ${userData.name}!`,
          res.data?.isNewUser
            ? "Your Google account has been registered. You can add your delivery address anytime in Profile."
            : "Signed in with Google successfully."
        );
        navigate("/");
      } catch (err) {
        const serverMsg = err.response?.data?.message || err.response?.data?.error;
        swError(
          "Google Sign-In Failed",
          serverMsg || "Could not sign in with Google right now. Please try again."
        );
      } finally {
        setSubmitting(false);
      }
    },
    [hasJwtFormat, login, navigate]
  );

  useEffect(() => {
    if (clientId) {
      setConfigLoaded(true);
      return;
    }
    let active = true;
    axios
      .get(`${API_BASE}/api/auth/config`, { timeout: 15000 })
      .then((res) => {
        const id = sanitizeGoogleClientId(res.data?.googleClientId);
        cachedBackendGoogleClientId = id;
        if (active) {
          if (id) setClientId(id);
          setConfigLoaded(true);
        }
      })
      .catch(() => {
        if (active) setConfigLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [clientId]);

  useEffect(() => {
    if (!clientId || !buttonContainerRef.current) return;
    let cancelled = false;

    loadGoogleIdentityScript()
      .then((googleObj) => {
        if (cancelled || !googleObj?.accounts?.id || !buttonContainerRef.current) return;
        googleObj.accounts.id.initialize({
          client_id: clientId,
          callback: handleGoogleCredential,
        });
        buttonContainerRef.current.innerHTML = "";
        const measuredWidth = wrapperRef.current?.offsetWidth || buttonContainerRef.current.offsetWidth || 300;
        const width = Math.min(Math.max(measuredWidth, 220), 400);
        googleObj.accounts.id.renderButton(buttonContainerRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: mode === "signup" ? "signup_with" : "continue_with",
          shape: "rectangular",
          logo_alignment: "left",
          width,
        });
        setGisReady(true);
      })
      .catch(() => {
        if (!cancelled) setGisReady(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, mode, handleGoogleCredential]);

  const handleFallbackClick = () => {
    if (!configLoaded) {
      swError(
        "Connecting to Server",
        "Checking authentication service availability. Please try again in a moment."
      );
      return;
    }
    if (!clientId) {
      console.info(
        "[MediStore Auth] Google OAuth is not configured. Set GOOGLE_CLIENT_ID in backend/.env (or Render) and VITE_GOOGLE_CLIENT_ID in frontend/.env (or Vercel)."
      );
      swError(
        "Google Sign-In Unavailable",
        "Google Sign-In is not enabled on this server yet. Please continue with your email and password."
      );
      return;
    }
    swError(
      "Google Script Unavailable",
      "Could not load Google Sign-In right now. Please allow accounts.google.com or try email login."
    );
  };

  return (
    <Box ref={wrapperRef} sx={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
      {clientId && (
        <Box
          ref={buttonContainerRef}
          sx={{
            width: "100%",
            minHeight: gisReady ? 42 : 0,
            height: gisReady ? "auto" : 0,
            overflow: "hidden",
            display: "flex",
            justifyContent: "center",
            pointerEvents: disabled || submitting ? "none" : "auto",
            opacity: disabled || submitting ? 0.65 : 1,
          }}
        />
      )}

      {(!clientId || !gisReady) && (
        <Button
          fullWidth
          variant="outlined"
          disabled={disabled || submitting}
          onClick={handleFallbackClick}
          startIcon={<GoogleLogo />}
          sx={{
            py: 1.1,
            borderColor: "#dadce0",
            color: "#3c4043",
            bgcolor: "#fff",
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            "&:hover": {
              bgcolor: "#f8f9fa",
              borderColor: "#c6c9ce",
            },
          }}
        >
          {submitting
            ? "Connecting Google…"
            : mode === "signup"
              ? "Sign up with Google"
              : "Continue with Google"}
        </Button>
      )}

      {submitting && (
        <Typography variant="caption" sx={{ color: "#00695c", fontWeight: 600 }}>
          Verifying Google account…
        </Typography>
      )}
    </Box>
  );
}
