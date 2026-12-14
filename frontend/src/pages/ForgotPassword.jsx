import React, { useState, useEffect } from "react";
import {
  Box, Card, CardContent, TextField, Button, Typography, Alert
} from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import PasswordField from "../components/PasswordField.jsx";
import { API_BASE } from "../utils/api.jsx";
import { swSuccess, swError, swValidation } from "../utils/swal.jsx";
import { isValidEmail, getEmailHelperText } from "../utils/validation.js";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState("request"); // "request" | "verify"
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState("");
  const emailError = getEmailHelperText(email, emailTouched);

  // Wake Render backend while user types email
  useEffect(() => {
    axios.get(`${API_BASE}/`, { timeout: 60000 }).catch(() => {});
  }, []);

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setEmailTouched(true);
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      swValidation("Please enter a valid registered email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/api/auth/forgot-password`,
        { email: trimmedEmail },
        { timeout: 60000 }
      );
      const msg =
        res.data?.message ||
        "If an account with that email exists, a 6-digit OTP has been sent to your email.";
      setSentMessage(msg);
      setStep("verify");
      swSuccess("OTP Sent", msg);
    } catch (err) {
      if (err.response) {
        if (err.response.status === 404) {
          swError(
            "Reset Service Not Live",
            "Password reset is not available on the connected server yet. Please deploy the latest backend or connect to your local backend."
          );
        } else {
          swError(
            "OTP Request Failed",
            err.response.data?.message || "Could not send password reset OTP right now."
          );
        }
      } else {
        swError(
          "Server Unavailable",
          err.code === "ECONNABORTED"
            ? "Request timed out while waking up the server. Please try again."
            : "Server is unavailable or waking up. Please try again in a moment."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndReset = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();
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
        "Password Reset Successful",
        res.data?.message || "Your password has been updated. Please log in."
      );
      navigate("/login");
    } catch (err) {
      swError(
        "Reset Failed",
        err.response?.data?.message || "Invalid or expired OTP. Please check your email or request a new OTP."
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
            maxWidth: 430,
            borderRadius: 3,
            boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          }}
        >
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Typography variant="h5" align="center" sx={{ fontWeight: "bold", mb: 1, color: "#004d40" }}>
              {step === "request" ? "Forgot Password" : "Verify OTP & Reset Password"}
            </Typography>
            <Typography align="center" sx={{ fontSize: 13, color: "#666", mb: 2 }}>
              {step === "request"
                ? "Enter your registered email address to receive a 6-digit reset OTP."
                : `Enter the 6-digit OTP sent to ${email.trim().toLowerCase()}`}
            </Typography>

            {sentMessage && (
              <Alert severity="success" sx={{ mb: 2, fontSize: 13 }}>
                {sentMessage} Check your Inbox &amp; Spam folder.
              </Alert>
            )}

            {step === "request" ? (
              <Box component="form" onSubmit={handleSendOtp}>
                <TextField
                  label="Registered Email Address"
                  placeholder="e.g. rahul.sharma@gmail.com"
                  autoComplete="email"
                  type="email"
                  required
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
                  {loading ? "Sending OTP…" : "Send 6-Digit OTP"}
                </Button>
              </Box>
            ) : (
              <Box component="form" onSubmit={handleVerifyAndReset}>
                <TextField
                  label="6-Digit Email OTP"
                  placeholder="Enter 6-digit OTP (e.g. 482910)"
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
                  {loading ? "Resetting Password…" : "Verify OTP & Reset Password"}
                </Button>

                <Box sx={{ display: "flex", justifyContent: "space-between", mt: 1.5 }}>
                  <Button
                    type="button"
                    size="small"
                    disabled={loading}
                    onClick={() => {
                      setStep("request");
                      setOtp("");
                      setSentMessage("");
                    }}
                    sx={{ textTransform: "none", color: "#00695c", fontWeight: 600 }}
                  >
                    Change Email
                  </Button>
                  <Button
                    type="button"
                    size="small"
                    disabled={loading}
                    onClick={() => handleSendOtp()}
                    sx={{ textTransform: "none", color: "#00695c", fontWeight: 600 }}
                  >
                    Resend OTP
                  </Button>
                </Box>
              </Box>
            )}

            <Typography sx={{ mt: 2.5, fontSize: "14px", textAlign: "center" }}>
              Remember your password?{" "}
              <Link to="/login" style={{ color: "#00897b", textDecoration: "none", fontWeight: 600 }}>
                Back to Login
              </Link>
            </Typography>
          </CardContent>
        </Card>
      </Box>
      <Footer />
    </>
  );
}
