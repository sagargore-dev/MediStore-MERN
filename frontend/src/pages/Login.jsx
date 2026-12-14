import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Divider from "@mui/material/Divider";
import { Box } from "@mui/system";
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { swSuccess, swError, swValidation } from "../utils/swal.jsx";
import axios from "axios";
import { useAuth } from "../context/AuthContext.jsx";
import { API_BASE } from "../utils/api.jsx";
import PasswordField from "../components/PasswordField.jsx";
import GoogleAuthButton from "../components/GoogleAuthButton.jsx";
import { isValidEmail, getEmailHelperText } from "../utils/validation.js";

function Login() {
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, hasJwtFormat } = useAuth();
  const emailError = getEmailHelperText(email, emailTouched);

  // Wake Render backend while user types credentials
  useEffect(() => {
    axios.get(`${API_BASE}/`, { timeout: 60000 }).catch(() => {});
  }, []);

  const HandleLogin = async () => {
    setEmailTouched(true);
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      swValidation("Please enter your email and password to continue.");
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      swValidation("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/api/auth/login`,
        { email: trimmedEmail, password },
        { timeout: 60000 }
      );
      const userData = res.data?.user;
      const authToken = res.data?.token;
      const jwtValid = hasJwtFormat(authToken);
      console.info("[MediStore Auth] /api/auth/login response", {
        status: res.status,
        hasToken: Boolean(authToken),
        hasUser: Boolean(userData),
        jwtValid,
      });
      if (!userData || !(userData.id || userData._id) || !jwtValid || !login(userData, authToken)) {
        swError("Login Failed", "Received an invalid authentication response from the server.");
        return;
      }
      await swSuccess(
        `Welcome back, ${userData.name}! 👋`,
        "Login successful. Redirecting you home…"
      );
      navigate("/");
    } catch (err) {
      const status = err.response?.status;
      console.info("[MediStore Auth] /api/auth/login error", {
        status: status || "NETWORK_ERROR",
        code: err.code || null,
      });
      if (err.response) {
        const serverMsg = err.response.data?.message || err.response.data?.error;
        const fallback = status >= 500
          ? "Server error occurred. Please try again."
          : "Invalid email or password.";
        swError("Login Failed", serverMsg || fallback);
      } else {
        const netMsg = err.code === "ECONNABORTED"
          ? "Request timed out while waking up the server. Please try again."
          : "Server is unavailable or waking up. Please try again in a moment.";
        swError("Login Failed", netMsg);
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
            maxWidth: 400,
            borderRadius: 3,
            boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          }}
        >
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Typography variant="h5" align="center" sx={{ fontWeight: "bold", mb: 1, color: "#004d40" }}>
              Login
            </Typography>
            <Typography align="center" sx={{ fontSize: 13, color: "#666", mb: 2 }}>
              Welcome back to MediStore
            </Typography>

            <TextField
              label="Email Address"
              placeholder="e.g. rahul@gmail.com"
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
            <PasswordField
              label="Password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              variant="outlined"
              size="small"
              fullWidth
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && HandleLogin()}
            />

            <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 0.5 }}>
              <Link
                to="/forgot-password"
                style={{ color: "#00695c", fontSize: "13px", fontWeight: 600, textDecoration: "none" }}
              >
                Forgot Password?
              </Link>
            </Box>

            <Button
              variant="contained"
              fullWidth
              sx={{
                mt: 2,
                bgcolor: "#00897b",
                "&:hover": { bgcolor: "#00695c" },
                borderRadius: 2,
                py: 1.3,
                fontWeight: 700,
                fontSize: 15,
              }}
              onClick={HandleLogin}
              disabled={loading}
            >
              {loading ? "Logging in…" : "Login"}
            </Button>

            <Divider sx={{ my: 2, fontSize: 12, color: "#777" }}>OR</Divider>

            <GoogleAuthButton mode="login" disabled={loading} />

            <Typography sx={{ mt: 2, fontSize: "14px", textAlign: "center" }}>
              Don&apos;t have an account?{" "}
              <Link to="/signup" style={{ color: "#00897b", textDecoration: "none", fontWeight: 600 }}>
                Sign Up
              </Link>
            </Typography>
          </CardContent>
        </Card>
      </Box>
      <Footer />
    </>
  );
}

export default Login;
