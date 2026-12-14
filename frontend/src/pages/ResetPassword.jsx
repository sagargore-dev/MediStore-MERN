import React, { useState } from "react";
import {
  Box, Card, CardContent, Button, Typography, TextField
} from "@mui/material";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import PasswordField from "../components/PasswordField.jsx";
import { API_BASE } from "../utils/api.jsx";
import { swSuccess, swError, swValidation } from "../utils/swal.jsx";
import { isValidEmail, getEmailHelperText } from "../utils/validation.js";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState(String(searchParams.get("email") || "").trim());
  const [emailTouched, setEmailTouched] = useState(false);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const emailError = getEmailHelperText(email, emailTouched);

  const handleReset = async (e) => {
    e.preventDefault();
    setEmailTouched(true);
    const trimmedEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      swValidation("Please enter your registered email address.");
      return;
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      swValidation("Please enter the 6-digit OTP sent to your email.");
      return;
    }
    if (password.length < 6) {
      swValidation("New password must be at least 6 characters long.");
      return;
    }
    if (password !== confirm) {
      swValidation("Passwords do not match. Please re-enter your new password.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/api/auth/reset-password`,
        { email: trimmedEmail, otp: cleanOtp, password },
        { timeout: 60000 }
      );
      await swSuccess(
        "Password Updated",
        res.data?.message || "Your password has been reset. Please log in."
      );
      navigate("/login");
    } catch (err) {
      swError(
        "Reset Failed",
        err.response?.data?.message || "OTP is invalid or expired. Please request a new one."
      );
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
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          background: "rgb(218, 250, 239)",
          p: 2,
        }}
      >
        <Card
          sx={{
            width: "100%",
            maxWidth: 420,
            borderRadius: 3,
            boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          }}
        >
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Typography variant="h5" align="center" sx={{ fontWeight: "bold", mb: 1, color: "#004d40" }}>
              Reset Password via OTP
            </Typography>
            <Typography align="center" sx={{ fontSize: 13, color: "#666", mb: 2 }}>
              Enter the 6-digit OTP from your email and choose a new password
            </Typography>

            <Box component="form" onSubmit={handleReset}>
              <TextField
                label="Registered Email Address"
                placeholder="e.g. rahul.sharma@gmail.com"
                type="email"
                required
                variant="outlined"
                size="small"
                fullWidth
                margin="dense"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setEmailTouched(true)}
                error={Boolean(emailError)}
                helperText={emailError}
              />
              <TextField
                label="6-Digit Email OTP"
                placeholder="Enter 6-digit OTP"
                required
                variant="outlined"
                size="small"
                fullWidth
                margin="dense"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputProps={{
                  maxLength: 6,
                  inputMode: "numeric",
                  style: { letterSpacing: "6px", fontWeight: 700, textAlign: "center" },
                }}
              />
              <PasswordField
                label="New Password"
                placeholder="Minimum 6 characters"
                autoComplete="new-password"
                required
                variant="outlined"
                size="small"
                fullWidth
                margin="dense"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <PasswordField
                label="Confirm New Password"
                placeholder="Re-enter new password"
                autoComplete="new-password"
                required
                variant="outlined"
                size="small"
                fullWidth
                margin="dense"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />

              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={loading}
                sx={{
                  mt: 2,
                  bgcolor: "#00897b",
                  "&:hover": { bgcolor: "#00695c" },
                  borderRadius: 2,
                  py: 1.3,
                  fontWeight: 700,
                  fontSize: 15,
                }}
              >
                {loading ? "Updating Password…" : "Verify OTP & Reset Password"}
              </Button>
            </Box>

            <Typography sx={{ mt: 2.5, fontSize: "14px", textAlign: "center" }}>
              Need an OTP?{" "}
              <Link to="/forgot-password" style={{ color: "#00897b", textDecoration: "none", fontWeight: 600 }}>
                Send OTP
              </Link>
              {" · "}
              <Link to="/login" style={{ color: "#00897b", textDecoration: "none", fontWeight: 600 }}>
                Login
              </Link>
            </Typography>
          </CardContent>
        </Card>
      </Box>
      <Footer />
    </>
  );
}
