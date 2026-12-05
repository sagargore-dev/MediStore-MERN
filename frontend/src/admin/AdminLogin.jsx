import React, { useState } from "react";
import { Box, Card, CardContent, Typography, TextField, Button } from "@mui/material";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import axios from "axios";
import { swSuccess, swError } from "../utils/swal.jsx";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { API_BASE, ADMIN_BASE_PATH } from "../utils/api.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { isValidEmail, getEmailHelperText } from "../utils/validation.js";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, hasJwtFormat } = useAuth();
  const navigate = useNavigate();
  const emailError = getEmailHelperText(email, emailTouched);

  const handleAdminLogin = async () => {
    setEmailTouched(true);
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) { swError("Missing Fields", "Please enter your admin email and password."); return; }
    if (!isValidEmail(trimmedEmail)) { swError("Invalid Email", "Please enter a valid admin email address."); return; }
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/api/auth/admin-login`,
        { email: trimmedEmail, password },
        { timeout: 60000 }
      );
      const userData = res.data?.user;
      const authToken = res.data?.token;
      if (!userData || !(userData.id || userData._id) || !hasJwtFormat(authToken) || !login(userData, authToken)) {
        swError("Access Denied", "Received an invalid authentication response from the server.");
        return;
      }
      await swSuccess("Admin Login Successful 🔐", `Welcome back, ${userData.name}!`);
      navigate(`${ADMIN_BASE_PATH}/dashboard`);
    } catch (err) {
      if (err.response) {
        const serverMsg = err.response.data?.message || err.response.data?.error;
        swError("Access Denied", serverMsg || "Invalid admin credentials. Please try again.");
      } else {
        swError("Access Denied", "Server is unavailable or waking up. Please try again in a moment.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", background: "linear-gradient(135deg, #00695c 0%, #004d40 100%)",
      display: "flex", justifyContent: "center", alignItems: "center" }}>
      <Card sx={{ width: 380, borderRadius: 4, boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
        <CardContent sx={{ p: 5 }}>
          <Box sx={{ textAlign: "center", mb: 3 }}>
            <AdminPanelSettingsIcon sx={{ fontSize: 56, color: "#00897b" }} />
            <Typography variant="h5" fontWeight={800} sx={{ mt: 1 }}>Admin Panel</Typography>
            <Typography variant="body2" color="text.secondary">MediStore Administration</Typography>
          </Box>
          <TextField label="Admin Email" type="email" fullWidth size="small" margin="normal"
            value={email} onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setEmailTouched(true)}
            error={Boolean(emailError)} helperText={emailError} />
          <PasswordField label="Password" fullWidth size="small" margin="normal"
            value={password} onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdminLogin()} />
          <Button fullWidth variant="contained" size="large" onClick={handleAdminLogin}
            disabled={loading}
            sx={{ mt: 3, bgcolor: "#00897b", borderRadius: 2, py: 1.4,
              fontWeight: 700, "&:hover": { bgcolor: "#004d40" } }}>
            {loading ? "Signing in..." : "Sign In as Admin"}
          </Button>
          <Typography align="center" sx={{ mt: 2, fontSize: 13, color: "#aaa" }}>
            User? <span style={{ color: "#00897b", cursor: "pointer" }}
              onClick={() => navigate("/login")}>Login here</span>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
