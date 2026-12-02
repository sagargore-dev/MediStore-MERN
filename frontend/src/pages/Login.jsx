import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import { Alert } from "@mui/material";
import { Box } from "@mui/system";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { swSuccess, swError, swValidation } from "../utils/swal.jsx";
import axios from "axios";
import { useAuth } from "../context/AuthContext.jsx";

// ── offline helpers ───────────────────────────────────────
const LS_USERS_KEY = "medistore_users";

const getUsers = () => {
  try { return JSON.parse(localStorage.getItem(LS_USERS_KEY)) || []; }
  catch { return []; }
};
// ─────────────────────────────────────────────────────────

function Login() {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [offline, setOffline]   = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  // ── offline fallback ─────────────────────────────────────
  const loginOffline = async () => {
    const users = getUsers();
    const found = users.find(
      (u) => u.email === email && u.password === password
    );
    if (!found) {
      swError(
        "Login Failed",
        "No matching account found. Please sign up first, or start the backend server."
      );
      return;
    }
    const fakeToken = btoa(
      JSON.stringify({ id: found.id, name: found.name, email: found.email, role: found.role })
    );
    login({ id: found.id, name: found.name, email: found.email, role: found.role }, fakeToken);
    setOffline(true);
    await swSuccess(
      `Welcome back, ${found.name}! 👋`,
      "Logged in (offline mode). Start the backend to use full features."
    );
    navigate("/");
  };

  // ── main handler ─────────────────────────────────────────
  const HandleLogin = async () => {
    if (!email || !password) {
      swValidation("Please enter your email and password to continue.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(
        "http://localhost:5000/api/auth/login",
        { email, password },
        { timeout: 10000 }
      );
      login(res.data.user, res.data.token);
      await swSuccess(
        `Welcome back, ${res.data.user.name}! 👋`,
        "Login successful. Redirecting you home…"
      );
      navigate("/");
    } catch (err) {
      if (!err.response) {
        // Network error — try localStorage
        await loginOffline();
      } else {
        swError(
          "Login Failed",
          err.response?.data?.message || "Invalid email or password. Please try again."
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
            maxWidth: 380,
            borderRadius: 3,
            boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          }}
        >
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Typography variant="h5" align="center" sx={{ fontWeight: "bold", mb: 1 }}>
              Login
            </Typography>
            <Typography align="center" sx={{ fontSize: 13, color: "#888", mb: 2 }}>
              Welcome back to MediStore
            </Typography>

            {offline && (
              <Alert severity="warning" sx={{ mb: 2, fontSize: 12 }}>
                Offline mode — backend server not detected. Start it for full features.
              </Alert>
            )}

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
              type="password"
              label="Password"
              variant="outlined"
              size="small"
              fullWidth
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && HandleLogin()}
            />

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

            <Typography sx={{ mt: 2, fontSize: "14px", textAlign: "center" }}>
              Don't have an account?{" "}
              <Link to="/signup" style={{ color: "#00897b", textDecoration: "none", fontWeight: 600 }}>
                Sign Up
              </Link>
            </Typography>
            <Typography sx={{ mt: 1, fontSize: "13px", textAlign: "center" }}>
              Admin?{" "}
              <Link to="/admin/login" style={{ color: "#d32f2f", textDecoration: "none", fontWeight: 600 }}>
                Admin Login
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
