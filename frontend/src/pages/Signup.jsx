import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import React, { useState, useEffect } from "react";
import {
  Card, CardContent, TextField, Button, Typography, Box, Divider
} from "@mui/material";
import { useNavigate, Link } from "react-router-dom";
import { swSuccess, swError, swValidation } from "../utils/swal.jsx";
import axios from "axios";
import { API_BASE } from "../utils/api.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import PasswordField from "../components/PasswordField.jsx";
import GoogleAuthButton from "../components/GoogleAuthButton.jsx";
import {
  isValidEmail,
  getEmailHelperText,
  isValidPhone,
  isValidPincode,
} from "../utils/validation.js";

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
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const emailError = getEmailHelperText(email, emailTouched);

  const validate = () => {
    setEmailTouched(true);
    if (
      !name.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim() ||
      !state.trim() ||
      !pincode.trim() ||
      !password ||
      !confirm
    ) {
      swValidation("Please fill in all required fields marked with *.");
      return false;
    }
    if (!isValidEmail(email)) {
      swValidation("Please enter a valid email address.");
      return false;
    }
    if (!isValidPhone(phone)) {
      swValidation("Please enter a valid 10-digit mobile number.");
      return false;
    }
    if (!isValidPincode(pincode)) {
      swValidation("Please enter a valid 6-digit PIN code.");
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
        {
          name: trimmedName,
          email: trimmedEmail,
          phone: phone.trim(),
          address: address.trim(),
          landmark: landmark.trim(),
          city: city.trim(),
          state: state.trim(),
          pincode: pincode.trim(),
          password,
        },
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
          py: 4,
        }}
      >
        <Card
          sx={{
            width: "100%",
            maxWidth: 500,
            borderRadius: 3,
            boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          }}
        >
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Typography variant="h5" align="center" gutterBottom sx={{ fontWeight: "bold", color: "#004d40" }}>
              Create Account
            </Typography>
            <Typography align="center" sx={{ fontSize: 13, color: "#666", mb: 2 }}>
              Join MediStore for fast medicine &amp; healthcare delivery
            </Typography>

            <TextField
              label="Full Name"
              placeholder="e.g. Rahul Sharma"
              autoComplete="name"
              required
              variant="outlined"
              size="small"
              fullWidth
              margin="dense"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5, mt: 0.5 }}>
              <TextField
                label="Email Address"
                placeholder="e.g. rahul@gmail.com"
                autoComplete="email"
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
                label="Mobile Number"
                placeholder="10-digit mobile (e.g. 9876543210)"
                autoComplete="tel"
                type="tel"
                required
                variant="outlined"
                size="small"
                fullWidth
                margin="dense"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Box>

            <TextField
              label="Delivery Street / House Address"
              placeholder="House / Flat No., Building, Street, Area"
              autoComplete="street-address"
              required
              variant="outlined"
              size="small"
              fullWidth
              margin="dense"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />

            <TextField
              label="Landmark (Optional)"
              placeholder="e.g. Near City Hospital, Opp. Bus Stand"
              variant="outlined"
              size="small"
              fullWidth
              margin="dense"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
            />

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr 1fr" }, gap: 1.5 }}>
              <TextField
                label="City"
                placeholder="e.g. Pune"
                autoComplete="address-level2"
                required
                variant="outlined"
                size="small"
                fullWidth
                margin="dense"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <TextField
                label="State"
                placeholder="e.g. Maharashtra"
                autoComplete="address-level1"
                required
                variant="outlined"
                size="small"
                fullWidth
                margin="dense"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
              <TextField
                label="PIN Code"
                placeholder="e.g. 411001"
                autoComplete="postal-code"
                required
                variant="outlined"
                size="small"
                fullWidth
                margin="dense"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
              />
            </Box>

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5 }}>
              <PasswordField
                label="Password"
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
                label="Confirm Password"
                placeholder="Re-enter password"
                autoComplete="new-password"
                required
                variant="outlined"
                size="small"
                fullWidth
                margin="dense"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSignup()}
              />
            </Box>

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

            <Divider sx={{ my: 2, fontSize: 12, color: "#777" }}>OR</Divider>

            <GoogleAuthButton mode="signup" disabled={loading} />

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
