import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import React, { useState } from "react";
import {
  Card, CardContent, TextField, Button, Typography, Box, Alert
} from "@mui/material";
import { useNavigate, Link } from "react-router-dom";
import { swSuccess, swError, swValidation } from "../utils/swal.jsx";
import axios from "axios";
import { useAuth } from "../context/AuthContext.jsx";

// ── helpers ──────────────────────────────────────────────
const LS_USERS_KEY = "medistore_users";

const getUsers = () => {
  try { return JSON.parse(localStorage.getItem(LS_USERS_KEY)) || []; }
  catch { return []; }
};
const saveUsers = (users) =>
  localStorage.setItem(LS_USERS_KEY, JSON.stringify(users));

// ─────────────────────────────────────────────────────────

const Signup = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [loading, setLoading]   = useState(false);
  const [mode, setMode]         = useState(""); // "" | "online" | "offline"

  // ── validation ──────────────────────────────────────────
  const validate = () => {
    if (!name || !email || !password || !confirm) {
      swValidation("All fields are required. Please fill in every field.");
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      swValidation("Please enter a valid email address.");
      return false;
    }
    if (password.length < 6) {
      swValidation("Password must be at least 6 characters long.");
      return false;
    }
    if (password !== confirm) {
      swValidation("Passwords do not match. Please re-enter your password.");
      return false;
    }
    return true;
  };

  // ── offline fallback (localStorage) ────────────────────
  const signupOffline = async () => {
    const users = getUsers();
    if (users.find((u) => u.email === email)) {
      swError("Account Exists", "An account with this email already exists. Please login.");
      return;
    }
    const newUser = {
      id: Date.now().toString(),
      name,
      email,
      password,          // plain — offline / demo only
      role: "user",
    };
    saveUsers([...users, newUser]);

    // create a mock token
    const fakeToken = btoa(JSON.stringify({ id: newUser.id, name, email, role: "user" }));
    login({ id: newUser.id, name, email, role: "user" }, fakeToken);
    setMode("offline");
    await swSuccess(
      `Welcome to MediStore, ${name}! 🎉`,
      "Account created (offline mode). Start the backend to sync with the database."
    );
    navigate("/");
  };

  // ── main handler ────────────────────────────────────────
  const handleSignup = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      // Try backend first
      const res = await axios.post(
        "http://localhost:5000/api/auth/signup",
        { name, email, password },
        { timeout: 10000 }
      );
      login(res.data.user, res.data.token);
      setMode("online");
      await swSuccess(
        `Welcome to MediStore, ${name}! 🎉`,
        "Your account has been created successfully."
      );
      navigate("/");
    } catch (err) {
      // Network error → fallback to localStorage
      if (!err.response) {
        await signupOffline();
      } else {
        // Backend responded with an error (e.g. user exists)
        swError(
          "Signup Failed",
          err.response?.data?.message || "Could not create account. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <HomeNavbar />
      <Box
        sx={{
          minHeight: "100vh",
          background: "rgb(218, 250, 239)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          p: 2,
        }}
      >
        <Card
          sx={{
            width: "100%",
            maxWidth: 400,
            borderRadius: 3,
            boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          }}
        >
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Typography variant="h5" align="center" gutterBottom sx={{ fontWeight: "bold" }}>
              Create Account
            </Typography>
            <Typography align="center" sx={{ fontSize: 13, color: "#888", mb: 2 }}>
              Join MediStore today
            </Typography>

            {/* Offline notice */}
            <Alert severity="info" sx={{ mb: 2, fontSize: 12, display: mode === "offline" ? "flex" : "none" }}>
              Running in offline mode — start the backend server to sync with MongoDB.
            </Alert>

            <TextField
              label="Full Name"
              variant="outlined"
              size="small"
              fullWidth
              margin="normal"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextField
              label="Email"
              variant="outlined"
              size="small"
              fullWidth
              margin="normal"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <TextField
              label="Password"
              variant="outlined"
              size="small"
              fullWidth
              type="password"
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <TextField
              label="Confirm Password"
              variant="outlined"
              size="small"
              fullWidth
              type="password"
              margin="normal"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSignup()}
            />

            <Button
              fullWidth
              variant="contained"
              sx={{
                mt: 2,
                py: 1.3,
                bgcolor: "#00897b",
                "&:hover": { bgcolor: "#00695c" },
                borderRadius: 2,
                fontWeight: 700,
                fontSize: 15,
              }}
              onClick={handleSignup}
              disabled={loading}
            >
              {loading ? "Creating Account…" : "SIGN UP"}
            </Button>

            <Typography align="center" sx={{ mt: 2, fontSize: 14 }}>
              Already have an account?{" "}
              <Link to="/login" style={{ color: "#00897b", fontWeight: 600, textDecoration: "none" }}>
                Login
              </Link>
            </Typography>
          </CardContent>
        </Card>
      </Box>
      <Footer />
    </>
  );
};

export default Signup;
