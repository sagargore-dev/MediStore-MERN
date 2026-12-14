import React, { useEffect, useState } from "react";
import { Box, Card, CardContent, Typography, Button, Chip, CircularProgress } from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext.jsx";
import { API_BASE } from "../utils/api.jsx";

export default function PaymentStatus() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart, token, isAuthenticated } = useAuth();

  const statusParam = searchParams.get("status");
  const orderId = searchParams.get("orderId");
  const txnid = searchParams.get("txnid");
  const amount = searchParams.get("amount");
  const method = searchParams.get("method");
  const detail = searchParams.get("detail");
  const message = searchParams.get("message");
  const [verifying, setVerifying] = useState(Boolean(statusParam === "success" && isAuthenticated));
  const [verifiedOrder, setVerifiedOrder] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (statusParam !== "success" || !isAuthenticated || (!orderId && !txnid)) {
      setVerifying(false);
      setIsSuccess(false);
      return;
    }

    let cancelled = false;
    setVerifying(true);
    axios
      .get(`${API_BASE}/api/orders/my`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (cancelled) return;
        const orders = Array.isArray(res.data) ? res.data : [];
        const match = orders.find(
          (o) =>
            (orderId && String(o._id) === orderId) ||
            (txnid && o.transactionId === txnid)
        );
        if (match && match.paymentStatus === "paid") {
          setVerifiedOrder(match);
          setIsSuccess(true);
          clearCart();
        } else {
          setIsSuccess(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsSuccess(false);
      })
      .finally(() => {
        if (!cancelled) setVerifying(false);
      });

    return () => {
      cancelled = true;
    };
  }, [statusParam, isAuthenticated, orderId, txnid, token, clearCart]);

  if (verifying) {
    return (
      <>
        <HomeNavbar />
        <Box sx={{ minHeight: "80vh", background: "rgb(218,250,239)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CircularProgress sx={{ color: "#00897b" }} />
        </Box>
        <Footer />
      </>
    );
  }

  const displayOrderId = verifiedOrder?._id || orderId;
  const displayTxnId = verifiedOrder?.transactionId || txnid;
  const displayAmount = verifiedOrder?.totalAmount ?? amount;
  const displayMethod = verifiedOrder?.paymentMethod || method;

  return (
    <>
      <HomeNavbar />
      <Box
        sx={{
          minHeight: "80vh",
          background: "rgb(218,250,239)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: 2,
        }}
      >
        <Card sx={{ maxWidth: 460, width: "100%", borderRadius: 3, boxShadow: "0 4px 20px rgba(0,0,0,0.12)" }}>
          <CardContent sx={{ p: 4, textAlign: "center" }}>
            {isSuccess ? (
              <CheckCircleOutlineIcon sx={{ fontSize: 64, color: "#00897b", mb: 1 }} />
            ) : (
              <ErrorOutlineIcon sx={{ fontSize: 64, color: "#e53935", mb: 1 }} />
            )}

            <Typography variant="h5" sx={{ fontWeight: 800, mb: 1, color: isSuccess ? "#00695c" : "#c62828" }}>
              {isSuccess ? "Order Confirmed!" : "Payment Failed"}
            </Typography>

            <Typography sx={{ color: "#555", mb: 2.5, fontSize: 14 }}>
              {isSuccess
                ? "Your payment has been recorded in MongoDB and your order is confirmed."
                : message || "Your simulated payment failed. Your cart items are still saved."}
            </Typography>

            <Box sx={{ display: "flex", flexDirection: "column", gap: 1, mb: 3, textAlign: "left",
              bgcolor: "#f8faf9", p: 2, borderRadius: 2 }}>
              {displayOrderId && (
                <Typography sx={{ fontSize: 13 }}>
                  <b>Order ID:</b> <code>{displayOrderId}</code>
                </Typography>
              )}
              {displayTxnId && (
                <Typography sx={{ fontSize: 13 }}>
                  <b>Transaction ID:</b> <code>{displayTxnId}</code>
                </Typography>
              )}
              {displayMethod && (
                <Typography sx={{ fontSize: 13 }}>
                  <b>Method:</b> {displayMethod.toUpperCase()}{detail ? ` (${detail})` : ""}
                </Typography>
              )}
              {displayAmount && (
                <Typography sx={{ fontSize: 13 }}>
                  <b>Amount:</b> ₹{displayAmount}
                </Typography>
              )}
              <Box>
                <Chip
                  label={isSuccess ? "PAYMENT SUCCESS" : "PAYMENT FAILED"}
                  color={isSuccess ? "success" : "error"}
                  size="small"
                  sx={{ fontWeight: 700 }}
                />
              </Box>
            </Box>

            <Box sx={{ display: "flex", gap: 2, justifyContent: "center", flexWrap: "wrap" }}>
              {isSuccess ? (
                <>
                  <Button variant="contained" onClick={() => navigate("/orders")}
                    sx={{ bgcolor: "#00897b", "&:hover": { bgcolor: "#00695c" } }}>
                    Track My Order
                  </Button>
                  <Button variant="outlined" onClick={() => navigate("/")}
                    sx={{ borderColor: "#00897b", color: "#00897b" }}>
                    Continue Shopping
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="contained" onClick={() => navigate("/payment")}
                    sx={{ bgcolor: "#00897b", "&:hover": { bgcolor: "#00695c" } }}>
                    Retry Payment
                  </Button>
                  <Button variant="outlined" onClick={() => navigate("/cart")}
                    sx={{ borderColor: "#00897b", color: "#00897b" }}>
                    View Cart
                  </Button>
                </>
              )}
            </Box>
          </CardContent>
        </Card>
      </Box>
      <Footer />
    </>
  );
}
