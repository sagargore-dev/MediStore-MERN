import React, { useState, useEffect } from "react";
import {
  Box, Card, CardContent, Typography, TextField, Button,
  Avatar, Chip, Divider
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

export default function Profile() {
  const { user, token, login, logout, hasJwtFormat } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    address: user?.address || "",
    city: user?.city || "",
    pincode: user?.pincode || "",
    profilePhoto: user?.profilePhoto || "",
  });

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
    setForm({
      name: user.name || "",
      phone: user.phone || "",
      address: user.address || "",
      city: user.city || "",
      pincode: user.pincode || "",
      profilePhoto: user.profilePhoto || "",
    });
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

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      swValidation("Name cannot be empty.");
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
      if (!passwords.currentPassword) {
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
        address: form.address.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        profilePhoto: form.profilePhoto,
      };
      if (passwords.newPassword) {
        payload.currentPassword = passwords.currentPassword;
        payload.newPassword = passwords.newPassword;
      }

      const res = await axios.put(`${API_BASE}/api/auth/profile`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      login(res.data.user, res.data.token);
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      swSuccess("Profile Updated!", "Your profile details have been saved.");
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
        <Box sx={{ maxWidth: 600, mx: "auto" }}>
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
                <Chip
                  label={user.role?.toUpperCase() || "USER"}
                  size="small"
                  color={user.role === "admin" ? "error" : "success"}
                  sx={{ fontWeight: 700 }}
                />
              </Box>

              <Divider sx={{ mb: 3 }} />

              <Box component="form" onSubmit={handleSave} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <TextField
                  label="Full Name"
                  size="small"
                  fullWidth
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <TextField
                  label="Email"
                  size="small"
                  fullWidth
                  value={user.email}
                  disabled
                  helperText="Email address cannot be changed"
                />
                <TextField
                  label="Phone Number"
                  size="small"
                  fullWidth
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                <TextField
                  label="Default Shipping Address"
                  size="small"
                  fullWidth
                  multiline
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
                <Box sx={{ display: "flex", gap: 2 }}>
                  <TextField
                    label="City"
                    size="small"
                    fullWidth
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                  <TextField
                    label="Pincode"
                    size="small"
                    fullWidth
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  />
                </Box>

                <Divider sx={{ my: 1 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#00695c" }}>
                  Change Password (optional)
                </Typography>

                <PasswordField
                  label="Current Password"
                  size="small"
                  fullWidth
                  value={passwords.currentPassword}
                  onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                />
                <Box sx={{ display: "flex", gap: 2, flexDirection: { xs: "column", sm: "row" } }}>
                  <PasswordField
                    label="New Password"
                    size="small"
                    fullWidth
                    value={passwords.newPassword}
                    onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  />
                  <PasswordField
                    label="Confirm New Password"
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
