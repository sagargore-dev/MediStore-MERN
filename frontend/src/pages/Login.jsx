import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import { Box } from "@mui/system";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { swSuccess, swError, swValidation } from "../utils/swal.jsx";
import axios from "axios";
import { useAuth } from "../context/AuthContext.jsx";
import { API_BASE } from "../utils/api.jsx";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, hasJwtFormat } = useAuth();

  const HandleLogin = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      swValidation("Please enter your email and password to continue.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/api/auth/login`,
        { email: trimmedEmail, password },
        { timeout: 30000 }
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
      const message = err.response?.data?.message
        || (!err.response
          ? "Server is unavailable or waking up. Please try again in a moment."
          : "Login failed. Please check your credentials and try again.");
      swError("Login Failed", message);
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
          </CardContent>
        </Card>
      </Box>
      <Footer />
    </>
  );
}

export default Login;
