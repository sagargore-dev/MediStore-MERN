import React, { useEffect, useState } from "react";
import {
  Box, Typography, Card, CardContent, Chip, Divider,
  Stepper, Step, StepLabel, Button, CircularProgress
} from "@mui/material";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE } from "../utils/api.jsx";
import { swWarning, swSuccess, swError } from "../utils/swal.jsx";

const ORDER_STEPS = ["placed", "confirmed", "processing", "shipped", "delivered"];

const STATUS_COLORS = {
  placed: "info",
  confirmed: "primary",
  processing: "warning",
  shipped: "secondary",
  delivered: "success",
  cancelled: "error",
};

export default function Orders() {
  const { user, token, logout, hasJwtFormat, addToCart } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    if (!user || !token || !hasJwtFormat(token)) {
      if (user || token) logout();
      navigate("/login");
      return;
    }
    axios.get(`${API_BASE}/api/orders/my`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((r) => setOrders(r.data))
      .catch((err) => {
        if (err.response?.status === 401) {
          logout();
          navigate("/login");
        }
      })
      .finally(() => setLoading(false));
  }, [user, token, logout, hasJwtFormat, navigate]);

  const formatDate = (d) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  const handleCancelOrder = async (orderId) => {
    const confirm = await swWarning(
      "Cancel Order?",
      "Are you sure you want to cancel this order?",
      "Yes, Cancel Order",
      "Keep Order"
    );
    if (!confirm.isConfirmed) return;

    setCancellingId(orderId);
    try {
      const r = await axios.put(
        `${API_BASE}/api/orders/${orderId}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? r.data.order || { ...o, orderStatus: "cancelled" } : o))
      );
      swSuccess("Order Cancelled", "Your order has been cancelled.", 1600);
    } catch (err) {
      swError("Cannot Cancel", err.response?.data?.message || "Failed to cancel order.");
    } finally {
      setCancellingId(null);
    }
  };

  const handleReorder = (order) => {
    order.items.forEach((item) => {
      addToCart(
        {
          productId: item.productId,
          name: item.name,
          image: item.image,
          price: item.price,
          desc: "",
        },
        item.quantity || 1
      );
    });
    swSuccess("Added to Cart 🛒", "Order items added back to your cart.", 1400);
    navigate("/cart");
  };

  return (
    <>
      <HomeNavbar />
      <Box sx={{ minHeight: "100vh", background: "rgb(218,250,239)", p: { xs: 2, md: 4 } }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 3, color: "#00695c" }}>
          📦 My Orders
        </Typography>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
            <CircularProgress sx={{ color: "#00897b" }} />
          </Box>
        ) : orders.length === 0 ? (
          <Box sx={{ textAlign: "center", mt: 8 }}>
            <Typography variant="h6" sx={{ color: "#888", mb: 2 }}>No orders yet</Typography>
            <Button variant="contained" onClick={() => navigate("/")}
              sx={{ bgcolor: "#00897b" }}>Shop Now</Button>
          </Box>
        ) : (
          orders.map((order) => (
            <Card key={order._id} sx={{ mb: 3, borderRadius: 3, boxShadow: "0 4px 16px rgba(0,0,0,0.1)" }}>
              <CardContent>
                {/* Order Header */}
                <Box sx={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 1, mb: 2 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: 14, md: 18 } }}>
                      Order #{order._id.slice(-8).toUpperCase()}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#666" }}>
                      Placed on {formatDate(order.createdAt)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                    <Chip label={order.orderStatus.toUpperCase()} color={STATUS_COLORS[order.orderStatus]} size="small" sx={{ fontWeight: 700 }} />
                    <Chip label={`Payment: ${order.paymentStatus}`}
                      color={
                        order.paymentStatus === "paid"
                          ? "success"
                          : order.paymentStatus === "failed"
                            ? "error"
                            : order.paymentStatus === "refunded"
                              ? "warning"
                              : "default"
                      }
                      size="small" />
                  </Box>
                </Box>

                {/* Progress Stepper */}
                {order.orderStatus !== "cancelled" && (
                  <Box sx={{ overflowX: "auto", mb: 2 }}>
                    <Stepper
                      activeStep={ORDER_STEPS.indexOf(order.orderStatus)}
                      sx={{ minWidth: 380, "& .MuiStepLabel-label": { fontSize: { xs: "10px", sm: "12px" } } }}>
                      {ORDER_STEPS.map((step) => (
                        <Step key={step}><StepLabel>{step.charAt(0).toUpperCase() + step.slice(1)}</StepLabel></Step>
                      ))}
                    </Stepper>
                  </Box>
                )}

                <Divider sx={{ mb: 2 }} />

                {/* Items */}
                {order.items.map((item, idx) => (
                  <Box key={idx} sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1.5 }}>
                    <img src={item.image} alt={item.name}
                      style={{ width: 56, height: 56, objectFit: "contain", background: "#f5f5f5",
                        borderRadius: 8, padding: 4, flexShrink: 0 }} />
                    <Box sx={{ flex: 1 }}>
                      <Typography sx={{ fontWeight: 600, fontSize: { xs: 13, md: 15 } }}>{item.name}</Typography>
                      <Typography sx={{ fontSize: 12, color: "#666" }}>Qty: {item.quantity} × ₹{item.price}</Typography>
                    </Box>
                    <Typography sx={{ fontWeight: 700, color: "#00695c" }}>₹{item.price * item.quantity}</Typography>
                  </Box>
                ))}

                <Divider sx={{ my: 2 }} />

                {/* Footer */}
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                  <Box>
                    <Typography sx={{ fontSize: 13, color: "#555" }}>
                      Payment: <b>{order.paymentMethod.toUpperCase()}</b>
                      {order.paymentDetails?.upiId && ` (${order.paymentDetails.upiId})`}
                      {order.paymentDetails?.cardLast4 && ` (${order.paymentDetails.cardNetwork || "Card"} •••• ${order.paymentDetails.cardLast4})`}
                    </Typography>
                    {order.transactionId && (
                      <Typography sx={{ fontSize: 12, color: "#666" }}>
                        Transaction ID: <code>{order.transactionId}</code>
                      </Typography>
                    )}
                    {order.paymentDetails?.failureReason && (
                      <Typography sx={{ fontSize: 12, color: "#c62828" }}>
                        Reason: {order.paymentDetails.failureReason}
                      </Typography>
                    )}
                    <Typography sx={{ fontSize: 13, color: "#555" }}>
                      Ship to: {order.shippingAddress?.city}, {order.shippingAddress?.pincode}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: "right" }}>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: "#00695c" }}>
                      Total: ₹{order.totalAmount}
                    </Typography>
                    <Chip label="Free Delivery" color="success" size="small" variant="outlined" sx={{ mb: 1 }} />
                    <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end", flexWrap: "wrap" }}>
                      {["placed", "confirmed"].includes(order.orderStatus) && (
                        <Button
                          size="small"
                          color="error"
                          variant="outlined"
                          disabled={cancellingId === order._id}
                          onClick={() => handleCancelOrder(order._id)}
                          sx={{ textTransform: "none", fontWeight: 600 }}
                        >
                          {cancellingId === order._id ? "Cancelling..." : "Cancel Order"}
                        </Button>
                      )}
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleReorder(order)}
                        sx={{ textTransform: "none", fontWeight: 600, borderColor: "#00897b", color: "#00897b" }}
                      >
                        🔄 Reorder
                      </Button>
                    </Box>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          ))
        )}
      </Box>
      <Footer />
    </>
  );
}
