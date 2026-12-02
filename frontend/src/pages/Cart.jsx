import React from "react";
import {
  Box, Typography, Card, CardContent, Button, IconButton,
  Divider, Chip, Paper
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import DeleteIcon from "@mui/icons-material/Delete";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import { swLoginRequired } from "../utils/swal.jsx";

export default function Cart() {
  const { cart, updateQuantity, removeFromCart, cartTotal, user, token, logout, isValidJwt } = useAuth();
  const navigate = useNavigate();

  const handleProceed = () => {
    if (!user || !token || !isValidJwt(token)) {
      if (user || token) logout();
      swLoginRequired(() => navigate("/login"));
      return;
    }
    navigate("/payment");
  };

  if (cart.length === 0) {
    return (
      <>
        <HomeNavbar />
        <Box sx={{ minHeight: "80vh", display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", background: "rgb(218,250,239)", gap: 2 }}>
          <ShoppingCartIcon sx={{ fontSize: 80, color: "#b2dfdb" }} />
          <Typography variant="h5" sx={{ fontWeight: 700, color: "#555" }}>Your cart is empty</Typography>
          <Typography sx={{ color: "#888" }}>Add medicines to get started</Typography>
          <Button variant="contained" sx={{ bgcolor: "#00897b", mt: 1 }} onClick={() => navigate("/")}>
            Browse Medicines
          </Button>
        </Box>
        <Footer />
      </>
    );
  }

  return (
    <>
      <HomeNavbar />
      <Box sx={{ minHeight: "100vh", background: "rgb(218,250,239)", p: { xs: 2, md: 4 } }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 3, color: "#00695c" }}>
          🛒 Your Cart
        </Typography>

        <Box sx={{ display: "flex", gap: 3, flexDirection: { xs: "column", lg: "row" } }}>
          {/* Cart Items */}
          <Box sx={{ flex: 1 }}>
            {cart.map((item) => (
              <Card key={item.productId} sx={{ mb: 2, borderRadius: 3, boxShadow: "0 2px 12px rgba(0,0,0,0.1)" }}>
                <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
                  {/* Top row: image + info + price/delete */}
                  <Box sx={{ display: "flex", alignItems: "flex-start", gap: { xs: 1.5, sm: 2 } }}>
                    {/* Product Image */}
                    <img src={item.image} alt={item.name}
                      style={{ width: 72, height: 72, objectFit: "contain", borderRadius: 8,
                        background: "#f9f9f9", padding: 4, flexShrink: 0 }} />

                    {/* Product Info */}
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: { xs: "13px", md: "16px" },
                        whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {item.name}
                      </Typography>
                      <Typography sx={{ color: "#666", mb: 0.5, fontSize: { xs: "11px", sm: "12px" },
                        display: { xs: "none", sm: "block" } }}>
                        {item.desc}
                      </Typography>
                      <Typography sx={{ color: "#00695c", fontWeight: 700, fontSize: { xs: "13px", sm: "15px" } }}>
                        ₹{item.price} each
                      </Typography>
                    </Box>

                    {/* Price total + Delete (top-right) */}
                    <Box sx={{ textAlign: "right", flexShrink: 0 }}>
                      <Typography sx={{ fontWeight: 800, color: "#00695c", fontSize: { xs: "14px", sm: "16px" } }}>
                        ₹{item.price * item.quantity}
                      </Typography>
                      <IconButton color="error" size="small" onClick={() => removeFromCart(item.productId)}
                        sx={{ p: 0.5 }}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </Box>

                  {/* Quantity row — always below on its own line */}
                  <Box sx={{ display: "flex", alignItems: "center", mt: 1.5, ml: { xs: 0, sm: "88px" } }}>
                    <IconButton size="small" onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      sx={{ border: "1px solid #ccc", borderRadius: 1, p: 0.3 }}>
                      <RemoveIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                    <Typography sx={{ mx: 1.5, fontWeight: 700, fontSize: 15, minWidth: 20, textAlign: "center" }}>
                      {item.quantity}
                    </Typography>
                    <IconButton size="small" onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      sx={{ border: "1px solid #ccc", borderRadius: 1, p: 0.3 }}>
                      <AddIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>

          {/* Order Summary */}
          <Paper sx={{ width: { xs: "100%", lg: 320 }, borderRadius: 3, p: 3, height: "fit-content",
            boxShadow: "0 4px 20px rgba(0,0,0,0.12)" }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Order Summary</Typography>
            <Divider sx={{ mb: 2 }} />

            {cart.map((item) => (
              <Box key={item.productId} sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                <Typography sx={{ fontSize: 13, color: "#555" }}>
                  {item.name} × {item.quantity}
                </Typography>
                <Typography sx={{ fontSize: 13, fontWeight: 600 }}>₹{item.price * item.quantity}</Typography>
              </Box>
            ))}

            <Divider sx={{ my: 2 }} />
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
              <Typography sx={{ color: "#666" }}>Subtotal</Typography>
              <Typography sx={{ fontWeight: 600 }}>₹{cartTotal}</Typography>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
              <Typography sx={{ color: "#666" }}>Delivery</Typography>
              <Chip label="FREE" color="success" size="small" />
            </Box>
            <Divider sx={{ my: 2 }} />
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Total</Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, color: "#00695c" }}>₹{cartTotal}</Typography>
            </Box>

            <Button fullWidth variant="contained" size="large" onClick={handleProceed}
              sx={{ bgcolor: "#00897b", borderRadius: 2, textTransform: "none", fontWeight: 700,
                fontSize: 16, py: 1.5, "&:hover": { bgcolor: "#00695c" } }}>
              Proceed to Payment →
            </Button>
          </Paper>
        </Box>
      </Box>
      <Footer />
    </>
  );
}
