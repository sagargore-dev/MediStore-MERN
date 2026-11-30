import React, { useState } from "react";
import {
  Box, Typography, Card, CardContent, Button, TextField,
  Radio, RadioGroup, FormControlLabel, Divider, Stepper,
  Step, StepLabel, Paper, Chip, Alert
} from "@mui/material";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import { swOrderSuccess, swError } from "../utils/swal.jsx";
import axios from "axios";
import "./Payment.css";

const steps = ["Shipping Address", "Payment Method", "Confirm Order"];

export default function Payment() {
  const { cart, cartTotal, clearCart, token, user } = useAuth();
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [upiId, setUpiId] = useState("");
  const [cardDetails, setCardDetails] = useState({ number: "", expiry: "", cvv: "", name: "" });
  const [address, setAddress] = useState({
    name: user?.name || "", phone: "", address: "", city: "", pincode: ""
  });
  const [errors, setErrors] = useState({});

  const validateAddress = () => {
    const e = {};
    if (!address.name) e.name = "Name required";
    if (!address.phone || address.phone.length < 10) e.phone = "Valid phone required";
    if (!address.address) e.address = "Address required";
    if (!address.city) e.city = "City required";
    if (!address.pincode || address.pincode.length < 6) e.pincode = "Valid pincode required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (activeStep === 0 && !validateAddress()) return;
    setActiveStep((s) => s + 1);
  };

  const handlePlaceOrder = async () => {
    setLoading(true);
    try {
      const transactionId = paymentMethod !== "cod" ? `TXN${Date.now()}` : null;
      const response = await axios.post(
        "http://localhost:5000/api/orders",
        { items: cart, totalAmount: cartTotal, paymentMethod, shippingAddress: address, transactionId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      clearCart();
      const orderId = response.data.order._id;
      swOrderSuccess(orderId, () => navigate("/orders"));
    } catch (err) {
      swError("Order Failed", err.response?.data?.message || "Could not place your order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!cart.length) {
    return (
      <>
        <HomeNavbar />
        <Box sx={{ minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center",
          flexDirection: "column", gap: 2 }}>
          <Typography variant="h5">Your cart is empty</Typography>
          <Button variant="contained" onClick={() => navigate("/")} sx={{ bgcolor: "#00897b" }}>
            Shop Now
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
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 3, color: "#00695c",
          fontSize: { xs: "22px", md: "32px" } }}>
          💳 Checkout
        </Typography>

        {/* Stepper - show on sm+ */}
        <Stepper activeStep={activeStep} sx={{ mb: 4, display: { xs: "none", sm: "flex" } }}>
          {steps.map((label) => (
            <Step key={label}><StepLabel>{label}</StepLabel></Step>
          ))}
        </Stepper>

        {/* Mobile step indicator */}
        <Box sx={{ display: { xs: "flex", sm: "none" }, mb: 2, gap: 1 }}>
          {steps.map((label, i) => (
            <Box key={label} sx={{
              flex: 1, height: 4, borderRadius: 2,
              bgcolor: i <= activeStep ? "#00897b" : "#ccc",
              transition: "background .3s"
            }} />
          ))}
        </Box>

        <Box sx={{ display: "flex", gap: 3, flexDirection: { xs: "column", lg: "row" } }}>

          {/* Main Form */}
          <Box sx={{ flex: 1 }}>
            <Card sx={{ borderRadius: 3, boxShadow: "0 4px 16px rgba(0,0,0,0.1)" }}>
              <CardContent sx={{ p: { xs: 2, md: 4 } }}>

                {/* Step 1: Address */}
                {activeStep === 0 && (
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>📍 Shipping Address</Typography>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <TextField label="Full Name" value={address.name} error={!!errors.name} helperText={errors.name}
                        onChange={(e) => setAddress({ ...address, name: e.target.value })} fullWidth size="small" />
                      <TextField label="Phone Number" value={address.phone} error={!!errors.phone} helperText={errors.phone}
                        onChange={(e) => setAddress({ ...address, phone: e.target.value })} fullWidth size="small" />
                      <TextField label="Address" value={address.address} error={!!errors.address} helperText={errors.address}
                        onChange={(e) => setAddress({ ...address, address: e.target.value })} fullWidth multiline rows={2} size="small" />
                      <Box sx={{ display: "flex", gap: 2 }}>
                        <TextField label="City" value={address.city} error={!!errors.city} helperText={errors.city}
                          onChange={(e) => setAddress({ ...address, city: e.target.value })} fullWidth size="small" />
                        <TextField label="Pincode" value={address.pincode} error={!!errors.pincode} helperText={errors.pincode}
                          onChange={(e) => setAddress({ ...address, pincode: e.target.value })} fullWidth size="small" />
                      </Box>
                    </Box>
                  </Box>
                )}

                {/* Step 2: Payment */}
                {activeStep === 1 && (
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>💳 Payment Method</Typography>
                    <RadioGroup value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                      <Paper variant="outlined" sx={{ p: 2, mb: 1.5, borderRadius: 2,
                        borderColor: paymentMethod === "cod" ? "#00897b" : "#ddd" }}>
                        <FormControlLabel value="cod" control={<Radio color="success" />}
                          label={<Box><Typography fontWeight={600}>Cash on Delivery</Typography>
                            <Typography variant="caption" color="text.secondary">Pay when your order arrives</Typography></Box>} />
                      </Paper>
                      <Paper variant="outlined" sx={{ p: 2, mb: 1.5, borderRadius: 2,
                        borderColor: paymentMethod === "upi" ? "#00897b" : "#ddd" }}>
                        <FormControlLabel value="upi" control={<Radio color="success" />}
                          label={<Box><Typography fontWeight={600}>UPI Payment</Typography>
                            <Typography variant="caption" color="text.secondary">PhonePe, GPay, Paytm etc.</Typography></Box>} />
                        {paymentMethod === "upi" && (
                          <TextField label="UPI ID (e.g. 9876543210@paytm)" value={upiId}
                            onChange={(e) => setUpiId(e.target.value)} fullWidth size="small" sx={{ mt: 2 }} />
                        )}
                      </Paper>
                      <Paper variant="outlined" sx={{ p: 2, mb: 1.5, borderRadius: 2,
                        borderColor: paymentMethod === "card" ? "#00897b" : "#ddd" }}>
                        <FormControlLabel value="card" control={<Radio color="success" />}
                          label={<Box><Typography fontWeight={600}>Credit / Debit Card</Typography>
                            <Typography variant="caption" color="text.secondary">Visa, Mastercard, RuPay</Typography></Box>} />
                        {paymentMethod === "card" && (
                          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 1.5 }}>
                            <TextField label="Cardholder Name" value={cardDetails.name}
                              onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })} fullWidth size="small" />
                            <TextField label="Card Number" value={cardDetails.number} inputProps={{ maxLength: 16 }}
                              onChange={(e) => setCardDetails({ ...cardDetails, number: e.target.value })} fullWidth size="small" />
                            <Box sx={{ display: "flex", gap: 2 }}>
                              <TextField label="Expiry (MM/YY)" value={cardDetails.expiry}
                                onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })} fullWidth size="small" />
                              <TextField label="CVV" value={cardDetails.cvv} type="password" inputProps={{ maxLength: 3 }}
                                onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value })} fullWidth size="small" />
                            </Box>
                          </Box>
                        )}
                      </Paper>
                      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2,
                        borderColor: paymentMethod === "netbanking" ? "#00897b" : "#ddd" }}>
                        <FormControlLabel value="netbanking" control={<Radio color="success" />}
                          label={<Box><Typography fontWeight={600}>Net Banking</Typography>
                            <Typography variant="caption" color="text.secondary">All major banks supported</Typography></Box>} />
                      </Paper>
                    </RadioGroup>
                  </Box>
                )}

                {/* Step 3: Confirm */}
                {activeStep === 2 && (
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>✅ Confirm Your Order</Typography>
                    <Alert severity="info" sx={{ mb: 2 }}>
                      Delivering to: <b>{address.name}</b>, {address.address}, {address.city} — {address.pincode}
                    </Alert>
                    <Alert severity="success" sx={{ mb: 2 }}>
                      Payment: <b>{paymentMethod.toUpperCase()}</b>
                      {paymentMethod === "upi" && upiId && ` — ${upiId}`}
                    </Alert>
                    <Typography sx={{ color: "#555", fontSize: 14 }}>
                      {cart.length} item(s) • Total: <b>₹{cartTotal}</b> • Free Delivery
                    </Typography>
                  </Box>
                )}

                {/* Navigation Buttons */}
                <Box sx={{ display: "flex", gap: 2, mt: 4, justifyContent: "space-between" }}>
                  {activeStep > 0 && (
                    <Button variant="outlined" onClick={() => setActiveStep((s) => s - 1)}
                      sx={{ borderColor: "#00897b", color: "#00897b" }}>
                      ← Back
                    </Button>
                  )}
                  <Button variant="contained" onClick={activeStep < 2 ? handleNext : handlePlaceOrder}
                    disabled={loading}
                    sx={{ ml: "auto", bgcolor: "#00897b", fontWeight: 700, px: 4,
                      "&:hover": { bgcolor: "#00695c" } }}>
                    {activeStep < 2 ? "Next →" : loading ? "Placing Order..." : "🛍 Place Order"}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Box>

          {/* Order Summary Sidebar */}
          <Paper sx={{ width: { xs: "100%", lg: 300 }, borderRadius: 3, p: 3, height: "fit-content",
            boxShadow: "0 4px 20px rgba(0,0,0,0.12)" }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Order Summary</Typography>
            <Divider sx={{ mb: 2 }} />
            {cart.map((item) => (
              <Box key={item.productId} sx={{ display: "flex", gap: 1.5, mb: 2, alignItems: "center" }}>
                <img src={item.image} alt={item.name}
                  style={{ width: 44, height: 44, objectFit: "contain", background: "#f9f9f9", borderRadius: 6 }} />
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{item.name}</Typography>
                  <Typography sx={{ fontSize: 12, color: "#666" }}>Qty: {item.quantity}</Typography>
                </Box>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>₹{item.price * item.quantity}</Typography>
              </Box>
            ))}
            <Divider sx={{ mb: 2 }} />
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
              <Typography>Delivery</Typography><Chip label="FREE" color="success" size="small" />
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
              <Typography variant="h6" fontWeight={800}>Total</Typography>
              <Typography variant="h6" fontWeight={800} color="#00695c">₹{cartTotal}</Typography>
            </Box>
          </Paper>
        </Box>
      </Box>
      <Footer />
    </>
  );
}
