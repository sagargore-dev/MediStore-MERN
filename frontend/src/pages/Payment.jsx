import React, { useState } from "react";
import {
  Box, Typography, Card, CardContent, Button, TextField,
  Radio, RadioGroup, FormControlLabel, Divider, Stepper,
  Step, StepLabel, Paper, Chip, Alert, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, Select, FormControl, InputLabel
} from "@mui/material";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import { swOrderSuccess, swError, swLoginRequired } from "../utils/swal.jsx";
import { API_BASE } from "../utils/api.jsx";
import axios from "axios";
import "./Payment.css";

const steps = ["Shipping Address", "Payment Method", "Confirm Order"];

const TEST_UPI_IDS = ["demo@okaxis", "gpay@okicici", "phonepe@ybl", "paytm@ptyes"];

const TEST_CARDS = [
  { label: "Test Visa", name: "Test User", number: "4012001037141112", expiry: "08/29", cvv: "123" },
  { label: "Test Mastercard", name: "Test User", number: "5123456789012346", expiry: "11/28", cvv: "456" },
  { label: "Test RuPay", name: "Test User", number: "6082015309577308", expiry: "05/30", cvv: "789" },
];

const FAILURE_REASONS = [
  "Insufficient funds in account",
  "Bank server timeout",
  "Invalid OTP / Declined by bank",
  "Daily transaction limit exceeded",
];

function detectCardNetwork(num) {
  const digits = num.replace(/\D/g, "");
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^(60|65|81|82|508)/.test(digits)) return "RuPay";
  if (/^3[47]/.test(digits)) return "Amex";
  return "";
}

export default function Payment() {
  const { cart, cartTotal, clearCart, token, user, logout, hasJwtFormat } = useAuth();
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [upiId, setUpiId] = useState("");
  const [cardDetails, setCardDetails] = useState({ name: "", number: "", expiry: "", cvv: "" });
  const [address, setAddress] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    alternatePhone: user?.alternatePhone || "",
    address: user?.address || "",
    landmark: user?.landmark || "",
    city: user?.city || "",
    state: user?.state || "",
    pincode: user?.pincode || "",
    addressType: user?.addressType || "home",
  });
  const [errors, setErrors] = useState({});

  // Mock gateway simulation modal state
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [gatewaySession, setGatewaySession] = useState(null);
  const [otp, setOtp] = useState("123456");
  const [failureReason, setFailureReason] = useState(FAILURE_REASONS[0]);
  const [simulating, setSimulating] = useState(false);

  const ensureValidSession = () => {
    if (!user || !token || !hasJwtFormat(token)) {
      if (user || token) logout();
      swError(
        "Session Expired",
        "Your login session is invalid or expired. Please log in again to place your order."
      ).then(() => navigate("/login"));
      return false;
    }
    return true;
  };

  const handleAuthOrApiError = (err, title, fallbackMsg) => {
    if (err.response?.status === 401) {
      logout();
      swError(
        "Session Expired",
        "Your login session is invalid or expired. Please log in again."
      ).then(() => navigate("/login"));
      return;
    }
    if (!err.response) {
      swError(
        title,
        `Cannot reach backend server at ${API_BASE}. Make sure the backend server is running.`
      );
      return;
    }
    if (err.response.status === 404 && !err.response?.data?.message) {
      swError(
        title,
        "Payment endpoint not found. Please restart the backend server (cd backend && npm run dev) so it loads the latest routes."
      );
      return;
    }
    swError(title, err.response?.data?.message || err.message || fallbackMsg);
  };

  const validateAddress = () => {
    const e = {};
    if (!address.name.trim()) e.name = "Name required";
    if (!address.phone || address.phone.replace(/\D/g, "").length < 10) e.phone = "Valid 10-digit phone required";
    if (!address.address.trim()) e.address = "Address required";
    if (!address.city.trim()) e.city = "City required";
    if (!address.pincode || address.pincode.replace(/\D/g, "").length < 6) e.pincode = "Valid 6-digit pincode required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validatePaymentInputs = () => {
    const e = {};
    if (paymentMethod === "upi") {
      if (!/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
        e.upiId = "Enter a valid UPI ID (e.g. demo@okaxis)";
      }
    } else if (paymentMethod === "card") {
      const digits = cardDetails.number.replace(/\D/g, "");
      if (!cardDetails.name.trim()) e.cardName = "Cardholder name required";
      if (digits.length < 13 || digits.length > 16) e.cardNumber = "Enter a 13-16 digit test card number";
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardDetails.expiry.trim())) e.cardExpiry = "Use MM/YY format";
      if (!/^\d{3,4}$/.test(cardDetails.cvv.trim())) e.cardCvv = "Enter 3-4 digit CVV";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (activeStep === 0 && !validateAddress()) return;
    if (activeStep === 1 && !validatePaymentInputs()) return;
    setErrors({});
    setActiveStep((s) => s + 1);
  };

  const handleInitiateMockGateway = async () => {
    if (!ensureValidSession()) return;
    setLoading(true);
    try {
      const { data } = await axios.post(
        `${API_BASE}/api/payment/initiate`,
        {
          items: cart,
          shippingAddress: address,
          paymentMethod,
          upiId: paymentMethod === "upi" ? upiId.trim() : undefined,
          cardNumber: paymentMethod === "card" ? cardDetails.number.replace(/\D/g, "") : undefined,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!data?.transactionId) {
        swError(
          "Backend Restart Required",
          "The running backend server is using older routes. Please restart the backend server (cd backend && npm run dev) and try again."
        );
        return;
      }
      setGatewaySession(data);
      setOtp("123456");
      setGatewayOpen(true);
    } catch (err) {
      handleAuthOrApiError(
        err,
        "Payment Initialization Failed",
        "Could not start MediStore Mock Gateway. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateOutcome = async (outcome) => {
    if (!gatewaySession) return;
    if (outcome === "success" && otp.trim().length < 4) {
      swError("Invalid OTP", "Please enter the test OTP (e.g. 123456) to simulate success.");
      return;
    }

    setSimulating(true);
    try {
      const { data } = await axios.post(
        `${API_BASE}/api/payment/process`,
        {
          transactionId: gatewaySession.transactionId,
          outcome,
          upiId: paymentMethod === "upi" ? upiId.trim() : undefined,
          cardNumber: paymentMethod === "card" ? cardDetails.number.replace(/\D/g, "") : undefined,
          failureReason: outcome === "failure" ? failureReason : undefined,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setGatewayOpen(false);
      const detail =
        paymentMethod === "upi"
          ? upiId.trim()
          : `${detectCardNetwork(cardDetails.number) || "Card"} •••• ${cardDetails.number.replace(/\D/g, "").slice(-4)}`;

      const params = new URLSearchParams({
        status: data.status,
        orderId: data.order._id,
        txnid: gatewaySession.transactionId,
        amount: String(gatewaySession.amount),
        method: paymentMethod,
        detail,
      });
      if (data.status !== "success") {
        params.set("message", data.message || failureReason);
      } else {
        clearCart();
      }
      navigate(`/payment/status?${params.toString()}`);
    } catch (err) {
      setGatewayOpen(false);
      handleAuthOrApiError(
        err,
        "Payment Processing Error",
        "Could not process simulated payment. Please try again."
      );
    } finally {
      setSimulating(false);
    }
  };

  const handleCodOrder = async () => {
    if (!ensureValidSession()) return;
    setLoading(true);
    try {
      const response = await axios.post(
        `${API_BASE}/api/orders`,
        { items: cart, totalAmount: cartTotal, paymentMethod: "cod", shippingAddress: address },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      clearCart();
      const orderId = response.data.order._id;
      swOrderSuccess(orderId, () => navigate("/orders"));
    } catch (err) {
      handleAuthOrApiError(
        err,
        "Order Failed",
        "Could not place your order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceOrder = () => {
    if (paymentMethod === "cod") {
      return handleCodOrder();
    }
    return handleInitiateMockGateway();
  };

  if (!user || !token) {
    return (
      <>
        <HomeNavbar />
        <Box sx={{ minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center",
          flexDirection: "column", gap: 2 }}>
          <Typography variant="h5">Please login to continue checkout</Typography>
          <Button variant="contained" onClick={() => swLoginRequired(() => navigate("/login"))}
            sx={{ bgcolor: "#00897b" }}>
            Login Now
          </Button>
        </Box>
        <Footer />
      </>
    );
  }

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

  const cardNetwork = detectCardNetwork(cardDetails.number);

  return (
    <>
      <HomeNavbar />
      <Box sx={{ minHeight: "100vh", background: "rgb(218,250,239)", p: { xs: 2, md: 4 } }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 3, color: "#00695c",
          fontSize: { xs: "22px", md: "32px" } }}>
          💳 Checkout
        </Typography>

        <Stepper activeStep={activeStep} sx={{ mb: 4, display: { xs: "none", sm: "flex" } }}>
          {steps.map((label) => (
            <Step key={label}><StepLabel>{label}</StepLabel></Step>
          ))}
        </Stepper>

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
          <Box sx={{ flex: 1 }}>
            <Card sx={{ borderRadius: 3, boxShadow: "0 4px 16px rgba(0,0,0,0.1)" }}>
              <CardContent sx={{ p: { xs: 2, md: 4 } }}>

                {/* Step 1: Address */}
                {activeStep === 0 && (
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>📍 Shipping Address</Typography>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <TextField
                        label="Full Name"
                        placeholder="e.g. Rahul Sharma"
                        required
                        value={address.name}
                        error={!!errors.name}
                        helperText={errors.name}
                        onChange={(e) => setAddress({ ...address, name: e.target.value })}
                        fullWidth
                        size="small"
                      />
                      <Box sx={{ display: "flex", gap: 2, flexDirection: { xs: "column", sm: "row" } }}>
                        <TextField
                          label="Mobile Number"
                          placeholder="10-digit mobile (e.g. 9876543210)"
                          required
                          value={address.phone}
                          error={!!errors.phone}
                          helperText={errors.phone}
                          onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                          fullWidth
                          size="small"
                        />
                        <TextField
                          label="Alternate Phone (Optional)"
                          placeholder="e.g. 9823012345"
                          value={address.alternatePhone}
                          onChange={(e) => setAddress({ ...address, alternatePhone: e.target.value })}
                          fullWidth
                          size="small"
                        />
                      </Box>
                      <TextField
                        label="Flat / House No., Building, Street, Area"
                        placeholder="House / Flat No., Street Name, Locality"
                        required
                        value={address.address}
                        error={!!errors.address}
                        helperText={errors.address}
                        onChange={(e) => setAddress({ ...address, address: e.target.value })}
                        fullWidth
                        multiline
                        rows={2}
                        size="small"
                      />
                      <TextField
                        label="Landmark (Optional)"
                        placeholder="e.g. Near City Hospital, Opp. Bus Stand"
                        value={address.landmark}
                        onChange={(e) => setAddress({ ...address, landmark: e.target.value })}
                        fullWidth
                        size="small"
                      />
                      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr 1fr" }, gap: 2 }}>
                        <TextField
                          label="City"
                          placeholder="e.g. Pune"
                          required
                          value={address.city}
                          error={!!errors.city}
                          helperText={errors.city}
                          onChange={(e) => setAddress({ ...address, city: e.target.value })}
                          fullWidth
                          size="small"
                        />
                        <TextField
                          label="State"
                          placeholder="e.g. Maharashtra"
                          value={address.state}
                          onChange={(e) => setAddress({ ...address, state: e.target.value })}
                          fullWidth
                          size="small"
                        />
                        <TextField
                          label="PIN Code"
                          placeholder="6-digit PIN (e.g. 411001)"
                          required
                          value={address.pincode}
                          error={!!errors.pincode}
                          helperText={errors.pincode}
                          onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                          fullWidth
                          size="small"
                        />
                      </Box>
                    </Box>
                  </Box>
                )}

                {/* Step 2: Payment Method */}
                {activeStep === 1 && (
                  <Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2, flexWrap: "wrap", gap: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>💳 Payment Method</Typography>
                      <Chip label="MediStore Mock Gateway (No KYC)" size="small" color="info" variant="outlined" />
                    </Box>

                    <RadioGroup value={paymentMethod} onChange={(e) => { setPaymentMethod(e.target.value); setErrors({}); }}>
                      {/* UPI Simulation */}
                      <Paper variant="outlined" sx={{ p: 2, mb: 1.5, borderRadius: 2,
                        borderColor: paymentMethod === "upi" ? "#00897b" : "#ddd" }}>
                        <FormControlLabel value="upi" control={<Radio color="success" />}
                          label={
                            <Box>
                              <Typography fontWeight={600}>UPI Payment (Simulated)</Typography>
                              <Typography variant="caption" color="text.secondary">
                                GPay, PhonePe, Paytm, BHIM — instant test simulation
                              </Typography>
                            </Box>
                          }
                        />
                        {paymentMethod === "upi" && (
                          <Box sx={{ mt: 2 }}>
                            <TextField
                              label="UPI ID (e.g. demo@okaxis)"
                              value={upiId}
                              error={!!errors.upiId}
                              helperText={errors.upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              fullWidth
                              size="small"
                            />
                            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mt: 1.5 }}>
                              {TEST_UPI_IDS.map((id) => (
                                <Chip
                                  key={id}
                                  label={id}
                                  size="small"
                                  clickable
                                  onClick={() => setUpiId(id)}
                                  color={upiId === id ? "success" : "default"}
                                  variant={upiId === id ? "filled" : "outlined"}
                                />
                              ))}
                            </Box>
                          </Box>
                        )}
                      </Paper>

                      {/* Debit / Credit Card Simulation */}
                      <Paper variant="outlined" sx={{ p: 2, mb: 1.5, borderRadius: 2,
                        borderColor: paymentMethod === "card" ? "#00897b" : "#ddd" }}>
                        <FormControlLabel value="card" control={<Radio color="success" />}
                          label={
                            <Box>
                              <Typography fontWeight={600}>Debit / Credit Card (Simulated)</Typography>
                              <Typography variant="caption" color="text.secondary">
                                Visa, Mastercard, RuPay — test card simulation
                              </Typography>
                            </Box>
                          }
                        />
                        {paymentMethod === "card" && (
                          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 1.5 }}>
                            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                              {TEST_CARDS.map((tc) => (
                                <Chip
                                  key={tc.label}
                                  label={tc.label}
                                  size="small"
                                  clickable
                                  variant="outlined"
                                  color="primary"
                                  onClick={() => setCardDetails({
                                    name: tc.name,
                                    number: tc.number,
                                    expiry: tc.expiry,
                                    cvv: tc.cvv,
                                  })}
                                />
                              ))}
                            </Box>
                            <TextField
                              label="Cardholder Name"
                              value={cardDetails.name}
                              error={!!errors.cardName}
                              helperText={errors.cardName}
                              onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
                              fullWidth
                              size="small"
                            />
                            <TextField
                              label={`Card Number${cardNetwork ? ` (${cardNetwork})` : ""}`}
                              value={cardDetails.number}
                              error={!!errors.cardNumber}
                              helperText={errors.cardNumber}
                              inputProps={{ maxLength: 16 }}
                              onChange={(e) => setCardDetails({ ...cardDetails, number: e.target.value.replace(/\D/g, "") })}
                              fullWidth
                              size="small"
                            />
                            <Box sx={{ display: "flex", gap: 2 }}>
                              <TextField
                                label="Expiry (MM/YY)"
                                value={cardDetails.expiry}
                                error={!!errors.cardExpiry}
                                helperText={errors.cardExpiry}
                                inputProps={{ maxLength: 5 }}
                                onChange={(e) => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                                fullWidth
                                size="small"
                              />
                              <TextField
                                label="CVV"
                                value={cardDetails.cvv}
                                error={!!errors.cardCvv}
                                helperText={errors.cardCvv}
                                type="password"
                                inputProps={{ maxLength: 4 }}
                                onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value.replace(/\D/g, "") })}
                                fullWidth
                                size="small"
                              />
                            </Box>
                          </Box>
                        )}
                      </Paper>

                      {/* Cash on Delivery */}
                      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2,
                        borderColor: paymentMethod === "cod" ? "#00897b" : "#ddd" }}>
                        <FormControlLabel value="cod" control={<Radio color="success" />}
                          label={
                            <Box>
                              <Typography fontWeight={600}>Cash on Delivery (COD)</Typography>
                              <Typography variant="caption" color="text.secondary">
                                Pay when your order arrives
                              </Typography>
                            </Box>
                          }
                        />
                      </Paper>
                    </RadioGroup>
                  </Box>
                )}

                {/* Step 3: Confirm */}
                {activeStep === 2 && (
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>✅ Confirm Your Order</Typography>
                    <Alert severity="info" sx={{ mb: 2 }}>
                      Delivering to: <b>{address.name}</b>, {address.address}
                      {address.landmark ? `, Near ${address.landmark}` : ""}, {address.city}
                      {address.state ? `, ${address.state}` : ""} — {address.pincode}
                    </Alert>
                    <Alert severity="success" sx={{ mb: 2 }}>
                      Payment: <b>{paymentMethod.toUpperCase()}</b>
                      {paymentMethod === "upi" && ` — ${upiId}`}
                      {paymentMethod === "card" && ` — ${cardNetwork || "Card"} •••• ${cardDetails.number.slice(-4)}`}
                    </Alert>
                    {paymentMethod !== "cod" && (
                      <Typography sx={{ color: "#00695c", fontSize: 13, mb: 1.5 }}>
                        Clicking Pay opens MediStore's simulated gateway where you can test both Payment Success and Payment Failure.
                      </Typography>
                    )}
                    <Typography sx={{ color: "#555", fontSize: 14 }}>
                      {cart.length} item(s) • Total: <b>₹{cartTotal}</b> • Free Delivery
                    </Typography>
                  </Box>
                )}

                {/* Navigation Buttons */}
                <Box sx={{ display: "flex", gap: 2, mt: 4, justifyContent: "space-between" }}>
                  {activeStep > 0 && (
                    <Button variant="outlined" onClick={() => setActiveStep((s) => s - 1)}
                      disabled={loading}
                      sx={{ borderColor: "#00897b", color: "#00897b" }}>
                      ← Back
                    </Button>
                  )}
                  <Button variant="contained" onClick={activeStep < 2 ? handleNext : handlePlaceOrder}
                    disabled={loading}
                    sx={{ ml: "auto", bgcolor: "#00897b", fontWeight: 700, px: 4,
                      "&:hover": { bgcolor: "#00695c" } }}>
                    {activeStep < 2
                      ? "Next →"
                      : loading
                        ? "Initializing..."
                        : paymentMethod === "cod"
                          ? "🛍 Place COD Order"
                          : `💳 Pay ₹${cartTotal}`}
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

      {/* MediStore Custom Mock Payment Gateway Simulator Dialog */}
      <Dialog open={gatewayOpen} onClose={() => !simulating && setGatewayOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ bgcolor: "#004d40", color: "white", fontWeight: 800 }}>
          🏥 MediStore Mock Payment Gateway
        </DialogTitle>
        <DialogContent sx={{ pt: 2.5 }}>
          {gatewaySession && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 1 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: "#f8faf9" }}>
                <Typography sx={{ fontSize: 12, color: "#666" }}>Transaction ID</Typography>
                <Typography sx={{ fontSize: 13, fontWeight: 700, mb: 1 }}>
                  <code>{gatewaySession.transactionId}</code>
                </Typography>
                <Typography sx={{ fontSize: 12, color: "#666" }}>Method &amp; Amount</Typography>
                <Typography sx={{ fontSize: 15, fontWeight: 800, color: "#00695c" }}>
                  {paymentMethod.toUpperCase()} • ₹{gatewaySession.amount}
                </Typography>
                <Typography sx={{ fontSize: 12, color: "#555", mt: 0.5 }}>
                  {paymentMethod === "upi"
                    ? `UPI ID: ${upiId}`
                    : `${cardNetwork || "Card"} ending in •••• ${cardDetails.number.slice(-4)}`}
                </Typography>
              </Paper>

              <TextField
                label="Test OTP (for Success simulation)"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                size="small"
                fullWidth
                inputProps={{ maxLength: 6 }}
                helperText="Default test OTP: 123456"
              />

              <FormControl size="small" fullWidth>
                <InputLabel>Failure Reason (if simulating failure)</InputLabel>
                <Select
                  label="Failure Reason (if simulating failure)"
                  value={failureReason}
                  onChange={(e) => setFailureReason(e.target.value)}
                >
                  {FAILURE_REASONS.map((r) => (
                    <MenuItem key={r} value={r}>{r}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 1, flexDirection: "column", gap: 1 }}>
          <Button
            fullWidth
            variant="contained"
            disabled={simulating}
            onClick={() => handleSimulateOutcome("success")}
            sx={{ bgcolor: "#00897b", fontWeight: 700, "&:hover": { bgcolor: "#00695c" } }}
          >
            {simulating ? "Processing..." : "✅ Simulate Payment Success"}
          </Button>
          <Button
            fullWidth
            variant="outlined"
            color="error"
            disabled={simulating}
            onClick={() => handleSimulateOutcome("failure")}
            sx={{ fontWeight: 700 }}
          >
            ❌ Simulate Payment Failure
          </Button>
        </DialogActions>
      </Dialog>

      <Footer />
    </>
  );
}
