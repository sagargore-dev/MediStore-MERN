import "./Contact.css";
import { Card, CardContent, TextField, Button, Typography, Box } from "@mui/material";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import { useState } from "react";
import { swSuccess, swError, swValidation } from "../utils/swal.jsx";
import axios from "axios";
import { API_BASE } from "../utils/api.jsx";
import { isValidEmail, getEmailHelperText } from "../utils/validation.js";

const Contact = () => {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [emailTouched, setEmailTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const emailError = getEmailHelperText(form.email, emailTouched);

  const handleSubmit = async () => {
    setEmailTouched(true);
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      swValidation("Name, Email and Message are required fields.");
      return;
    }
    if (!isValidEmail(form.email)) {
      swValidation("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/api/contact`, {
        ...form,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        message: form.message.trim(),
      });
      swSuccess("Message Sent! ✉️", "Thank you for reaching out. We'll get back to you within 24 hours.");
      setForm({ name: "", email: "", phone: "", message: "" });
      setEmailTouched(false);
    } catch (err) {
      swError("Failed to Send", "Something went wrong. Please try again or email us directly.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <HomeNavbar />
      <div className="box4">
        <div className="head4">
          <div className="head4-text">
            <h2>Contact Us</h2>
            <p>We'd love to hear from you! Reach out to us using the details below:</p>
            <p>📍 <strong>Address:</strong> Ahilyanagar, India</p>
            <p>📞 <strong>Phone:</strong> +91 8380902376</p>
            <p>✉ <strong>Email:</strong> sagargore7200@gmail.com</p>
          </div>
        </div>
        <Box sx={{ justifyContent: "center", alignItems: "center" }}>
          <Card sx={{ width: { xs: "100%", sm: 380 }, borderRadius: 3, maxWidth: 380 }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h5" align="center" gutterBottom sx={{ fontWeight: "bold" }}>
                Contact Form
              </Typography>
              <TextField label="Name" variant="outlined" size="small" fullWidth margin="normal"
                value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <TextField label="Email" variant="outlined" size="small" fullWidth type="email"
                margin="normal" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                onBlur={() => setEmailTouched(true)} error={Boolean(emailError)} helperText={emailError} />
              <TextField label="Phone" variant="outlined" size="small" fullWidth type="number"
                margin="normal" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <TextField label="Message" variant="outlined" size="small" fullWidth type="text"
                multiline rows={3} margin="normal" value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })} />
              <Button fullWidth variant="contained" sx={{ mt: 2, py: 1.2, bgcolor: "#00897b",
                "&:hover": { bgcolor: "#00695c" }, borderRadius: 2 }}
                onClick={handleSubmit} disabled={loading}>
                {loading ? "Sending..." : "Submit"}
              </Button>
            </CardContent>
          </Card>
        </Box>
      </div>
      <Footer />
    </>
  );
};

export default Contact;
