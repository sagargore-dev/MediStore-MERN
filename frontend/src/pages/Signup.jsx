import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import React, { useState, useEffect } from "react";
import {
  Card, CardContent, TextField, Button, Typography, Box
} from "@mui/material";
import { useNavigate, Link } from "react-router-dom";
import { swSuccess, swError, swValidation } from "../utils/swal.jsx";
import axios from "axios";
import { API_BASE } from "../utils/api.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { isValidEmail, getEmailHelperText } from "../utils/validation.js";

const Signup = () => {
  const navigate = useNavigate();
  const { login, hasJwtFormat } = useAuth();

  // Wake Render backend while user fills out signup form
  useEffect(() => {
    axios.get(`${API_BASE}/`, { timeout: 60000 }).catch(() => {});
  }, []);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const emailError = getEmailHelperText(email, emailTouched);

  const validate = () => {
    setEmailTouched(true);
    if (!name.trim() || !email.trim() || !password || !confirm) {
      swValidation("All fields are required. Please fill in every field.");
      return false;
    }
    if (!isValidEmail(email)) {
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

  const handleSignup = async () => {
    if (!validate()) return;
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/api/auth/signup`,
        { name: trimmedName, email: trimmedEmail, password },
        { timeout: 60000 }
      );
      const userData = res.data?.user;
      const authToken = res.data?.token;
      const jwtValid = hasJwtFormat(authToken);
      console.info("[MediStore Auth] /api/auth/signup response", {
        status: res.status,
        hasToken: Boolean(authToken),
        hasUser: Boolean(userData),
        jwtValid,
      });
      if (!userData || !(userData.id || userData._id) || !jwtValid || !login(userData, authToken)) {
        swError("Signup Failed", "Received an invalid authentication response from the server.");
        return;
      }
      await swSuccess(
        `Welcome to MediStore, ${userData.name}! 🎉`,
        "Your account has been created successfully."
      );
      navigate("/");
    } catch (err) {
      const status = err.response?.status;
      console.info("[MediStore Auth] /api/auth/signup error", {
        status: status || "NETWORK_ERROR",
        code: err.code || null,
      });
      if (err.response) {
        const serverMsg = err.response.data?.message || err.response.data?.error;
        const fallback = status >= 500
          ? "Server error occurred while creating account. Please try again."
          : "Could not create account. Please check your details.";
        swError("Signup Failed", serverMsg || fallback);
      } else {
        const netMsg = err.code === "ECONNABORTED"
          ? "Request timed out while waking up the server. Please try again."
          : "Server is unavailable or waking up. Please try again in a moment.";
        swError("Signup Failed", netMsg);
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
              type="email"
              variant="outlined"
              size="small"
              fullWidth
              margin="normal"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setEmailTouched(true)}
              error={Boolean(emailError)}
              helperText={emailError}
            />
            <PasswordField
              label="Password"
              variant="outlined"
              size="small"
              fullWidth
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <PasswordField
              label="Confirm Password"
              variant="outlined"
              size="small"
              fullWidth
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
