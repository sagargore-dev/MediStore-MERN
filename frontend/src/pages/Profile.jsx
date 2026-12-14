import React, { useState, useEffect } from "react";
import {
  Box, Card, CardContent, Typography, TextField, Button,
  Avatar, Chip, Divider, MenuItem, ToggleButtonGroup, ToggleButton
} from "@mui/material";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext.jsx";
import { API_BASE } from "../utils/api.jsx";
import { swSuccess, swError, swValidation } from "../utils/swal.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { resizeImageFileToDataUrl } from "../utils/image.js";
import { isValidPhone, isValidPincode } from "../utils/validation.js";

function mapUserToForm(u) {
  return {
    name: u?.name || "",
    phone: u?.phone || "",
    alternatePhone: u?.alternatePhone || "",
    address: u?.address || "",
    landmark: u?.landmark || "",
    city: u?.city || "",
    state: u?.state || "",
    pincode: u?.pincode || "",
    addressType: u?.addressType || "home",
    gender: u?.gender || "",
    dateOfBirth: u?.dateOfBirth || "",
    profilePhoto: u?.profilePhoto || "",
  };
}

export default function Profile() {
  const { user, token, login, logout, hasJwtFormat } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(() => mapUserToForm(user));

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (!user || !token) {
      navigate("/login");
      return;
    }
    setForm(mapUserToForm(user));
  }, [user, token, navigate]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 320, 0.82);
      setForm((prev) => ({ ...prev, profilePhoto: dataUrl }));
    } catch (err) {
      swValidation(err.message || "Please choose a valid image file.");
    } finally {
      e.target.value = "";
    }
  };

  const hasExistingPassword = user?.hasPassword !== false;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      swValidation("Full Name is required.");
      return;
    }
    if (!form.phone.trim() || !isValidPhone(form.phone)) {
      swValidation("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (form.alternatePhone.trim() && !isValidPhone(form.alternatePhone)) {
      swValidation("Please enter a valid 10-digit alternate phone number.");
      return;
    }
    if (!form.address.trim() || !form.city.trim() || !form.state.trim()) {
      swValidation("Delivery Address, City, and State are required.");
      return;
    }
    if (!form.pincode.trim() || !isValidPincode(form.pincode)) {
      swValidation("Please enter a valid 6-digit PIN code.");
      return;
    }

    if (passwords.newPassword || passwords.confirmPassword || passwords.currentPassword) {
      if (passwords.newPassword.length < 6) {
        swValidation("New password must be at least 6 characters.");
        return;
      }
      if (passwords.newPassword !== passwords.confirmPassword) {
        swValidation("New password and confirm password do not match.");
        return;
      }
      if (hasExistingPassword && !passwords.currentPassword) {
        swValidation("Please enter your current password to change it.");
        return;
      }
    }

    if (!hasJwtFormat(token)) {
      logout();
      navigate("/login");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        alternatePhone: form.alternatePhone.trim(),
        address: form.address.trim(),
        landmark: form.landmark.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        addressType: form.addressType || "home",
        gender: form.gender || "",
        dateOfBirth: form.dateOfBirth || "",
        profilePhoto: form.profilePhoto,
      };
      if (passwords.newPassword) {
        if (hasExistingPassword) {
          payload.currentPassword = passwords.currentPassword;
        }
        payload.newPassword = passwords.newPassword;
      }

      const res = await axios.put(`${API_BASE}/api/auth/profile`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      login(res.data.user, res.data.token);
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      swSuccess("Profile Updated!", "Your profile and delivery details have been saved.");
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/login");
        return;
      }
      swError("Update Failed", err.response?.data?.message || "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <>
      <HomeNavbar />
      <Box sx={{ minHeight: "100vh", background: "rgb(218,250,239)", p: { xs: 2, md: 4 } }}>
        <Box sx={{ maxWidth: 680, mx: "auto" }}>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 3, color: "#00695c", fontSize: { xs: "22px", md: "32px" } }}>
            👤 Edit Profile
          </Typography>

          <Card sx={{ borderRadius: 3, boxShadow: "0 4px 18px rgba(0,0,0,0.1)" }}>
            <CardContent sx={{ p: { xs: 2.5, md: 4 } }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3, flexWrap: "wrap" }}>
                <Avatar
                  src={form.profilePhoto || undefined}
                  alt={form.name || user.name}
                  sx={{ width: 68, height: 68, bgcolor: "#00897b", fontSize: 24, fontWeight: 700 }}
                >
                  {form.name?.[0]?.toUpperCase() || user.name?.[0]?.toUpperCase() || "U"}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 160 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>{user.name}</Typography>
                  <Typography variant="body2" sx={{ color: "#666", mb: 1 }}>{user.email}</Typography>
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                    <Button variant="outlined" component="label" size="small" sx={{ textTransform: "none", fontWeight: 600 }}>
                      📷 {form.profilePhoto ? "Change Photo" : "Upload Photo"}
                      <input type="file" hidden accept="image/*" onChange={handlePhotoUpload} />
                    </Button>
                    {form.profilePhoto && (
                      <Button
                        size="small"
                        color="error"
                        variant="outlined"
                        onClick={() => setForm((prev) => ({ ...prev, profilePhoto: "" }))}
                        sx={{ textTransform: "none" }}
                      >
                        Remove
                      </Button>
                    )}
                  </Box>
                </Box>
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                  {user.authProvider === "google" && (
                    <Chip label="Google Linked" size="small" color="info" variant="outlined" sx={{ fontWeight: 700 }} />
                  )}
                  <Chip
                    label={user.role?.toUpperCase() || "USER"}
                    size="small"
                    color={user.role === "admin" ? "error" : "success"}
                    sx={{ fontWeight: 700 }}
                  />
                </Box>
              </Box>

              <Divider sx={{ mb: 3 }} />

              <Box component="form" onSubmit={handleSave} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#00695c" }}>
                  Personal Details
                </Typography>

                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                  <TextField
                    label="Full Name"
                    placeholder="e.g. Rahul Sharma"
                    autoComplete="name"
                    size="small"
                    fullWidth
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                  <TextField
                    label="Email Address"
                    placeholder="your@email.com"
                    size="small"
                    fullWidth
                    value={user.email}
                    disabled
                    helperText="Verified account email cannot be changed"
                  />
                </Box>

                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                  <TextField
                    label="Mobile Number"
                    placeholder="10-digit mobile (e.g. 9876543210)"
                    autoComplete="tel"
                    type="tel"
                    size="small"
                    fullWidth
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                  <TextField
                    label="Alternate Phone (Optional)"
                    placeholder="e.g. 9823012345"
                    type="tel"
                    size="small"
                    fullWidth
                    value={form.alternatePhone}
                    onChange={(e) => setForm({ ...form, alternatePhone: e.target.value })}
                  />
                </Box>

                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                  <TextField
                    select
                    label="Gender (Optional)"
                    size="small"
                    fullWidth
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  >
                    <MenuItem value="">Prefer not to say</MenuItem>
                    <MenuItem value="male">Male</MenuItem>
                    <MenuItem value="female">Female</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </TextField>
                  <TextField
                    label="Date of Birth (Optional)"
                    type="date"
                    size="small"
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  />
                </Box>

                <Divider sx={{ my: 1 }} />
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#00695c" }}>
                    Default Shipping &amp; Delivery Address
                  </Typography>
                  <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={form.addressType}
                    onChange={(_, next) => next && setForm({ ...form, addressType: next })}
                    aria-label="Address type"
                  >
                    <ToggleButton value="home" sx={{ textTransform: "none", px: 1.5 }}>Home</ToggleButton>
                    <ToggleButton value="work" sx={{ textTransform: "none", px: 1.5 }}>Work</ToggleButton>
                    <ToggleButton value="other" sx={{ textTransform: "none", px: 1.5 }}>Other</ToggleButton>
                  </ToggleButtonGroup>
                </Box>

                <TextField
                  label="Flat / House No., Building, Street, Area"
                  placeholder="e.g. Flat 204, Sai Enclave, MG Road, Sector 4"
                  autoComplete="street-address"
                  size="small"
                  fullWidth
                  required
                  multiline
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />

                <TextField
                  label="Landmark (Optional)"
                  placeholder="e.g. Near City Hospital, Opposite Metro Gate 2"
                  size="small"
                  fullWidth
                  value={form.landmark}
                  onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                />

                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr 1fr" }, gap: 2 }}>
                  <TextField
                    label="City / Town"
                    placeholder="e.g. Ahilyanagar"
                    autoComplete="address-level2"
                    size="small"
                    fullWidth
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                  <TextField
                    label="State"
                    placeholder="e.g. Maharashtra"
                    autoComplete="address-level1"
                    size="small"
                    fullWidth
                    required
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                  />
                  <TextField
                    label="PIN Code"
                    placeholder="6-digit PIN (e.g. 414001)"
                    autoComplete="postal-code"
                    size="small"
                    fullWidth
                    required
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  />
                </Box>

                <Divider sx={{ my: 1 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#00695c" }}>
                  {hasExistingPassword ? "Change Password (optional)" : "Set Account Password (optional)"}
                </Typography>

                {hasExistingPassword && (
                  <PasswordField
                    label="Current Password"
                    placeholder="Enter your current password"
                    size="small"
                    fullWidth
                    value={passwords.currentPassword}
                    onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                  />
                )}
                <Box sx={{ display: "flex", gap: 2, flexDirection: { xs: "column", sm: "row" } }}>
                  <PasswordField
                    label="New Password"
                    placeholder="Minimum 6 characters"
                    size="small"
                    fullWidth
                    value={passwords.newPassword}
                    onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  />
                  <PasswordField
                    label="Confirm New Password"
                    placeholder="Re-enter new password"
                    size="small"
                    fullWidth
                    value={passwords.confirmPassword}
                    onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                  />
                </Box>

                <Box sx={{ display: "flex", gap: 2, mt: 2 }}>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={saving}
                    sx={{ bgcolor: "#00897b", fontWeight: 700, px: 4, "&:hover": { bgcolor: "#00695c" } }}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => navigate(-1)}
                    sx={{ borderColor: "#00897b", color: "#00897b" }}
                  >
                    Back
                  </Button>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Box>
      <Footer />
    </>
  );
}
