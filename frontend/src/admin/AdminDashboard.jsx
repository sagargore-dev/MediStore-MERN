import React, { useState, useEffect } from "react";
import {
  Box, Typography, Card, CardContent, Drawer, List, ListItem,
  ListItemIcon, ListItemText, AppBar, Toolbar, IconButton,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Chip, Select, MenuItem, Button, CircularProgress,
  Avatar, Divider, TextField, Dialog, DialogTitle, DialogContent, DialogActions,
  Switch, FormControlLabel
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import PaymentIcon from "@mui/icons-material/Payment";
import ContactMailIcon from "@mui/icons-material/ContactMail";
import CommentIcon from "@mui/icons-material/Comment";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import axios from "axios";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import { swError, swDeleteConfirm, swSuccess, swValidation } from "../utils/swal.jsx";
import { API_BASE, ADMIN_BASE_PATH } from "../utils/api.jsx";
import { CATEGORY_LABELS, ALL_PRODUCTS } from "../data/Products.js";
import PasswordField from "../components/PasswordField.jsx";
import { isValidEmail } from "../utils/validation.js";

const VALID_IMAGE_URL_RE = /^(\/|https?:\/\/|data:image\/(png|jpe?g|webp|gif);base64,)/i;

const DRAWER_WIDTH = 240;

const ORDER_STATUSES = ["placed", "confirmed", "processing", "shipped", "delivered", "cancelled"];
const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];
const GATEWAY_PAYMENT_STATUSES = ["pending", "success", "failed", "refunded"];
const CONTACT_STATUSES = ["new", "read", "replied"];

export default function AdminDashboard() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [stats, setStats] = useState({});
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [paymentSummary, setPaymentSummary] = useState({});
  const [contacts, setContacts] = useState([]);
  const [comments, setComments] = useState([]);
  const [products, setProducts] = useState([]);
  const [productForm, setProductForm] = useState({
    category: CATEGORY_LABELS[0],
    customCategory: "",
    name: "",
    desc: "",
    price: "",
    image: "",
  });
  const [addingProduct, setAddingProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [savingProductEdit, setSavingProductEdit] = useState(false);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [productSearch, setProductSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [newAdmin, setNewAdmin] = useState({ name: "", email: "", password: "" });
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    if (!user || user.role !== "admin") { navigate(`${ADMIN_BASE_PATH}/login`); return; }
    fetchStats();
  }, [user]);

  useEffect(() => {
    if (tab === "orders") fetchOrders();
    else if (tab === "payments") fetchPayments();
    else if (tab === "contacts") fetchContacts();
    else if (tab === "comments") fetchComments();
    else if (tab === "products") fetchProducts();
    else if (tab === "users") fetchUsers();
    else fetchStats();
  }, [tab]);

  const fetchStats = async () => {
    try {
      const r = await axios.get(`${API_BASE}/api/admin/stats`, authHeaders);
      setStats(r.data);
    } catch {}
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API_BASE}/api/orders/admin/all`, authHeaders);
      setOrders(r.data);
    } catch {} finally { setLoading(false); }
  };

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API_BASE}/api/payment/admin/all`, authHeaders);
      setPayments(r.data.payments || []);
      setPaymentSummary(r.data.summary || {});
    } catch {} finally { setLoading(false); }
  };

  const fetchContacts = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API_BASE}/api/contact/admin/all`, authHeaders);
      setContacts(r.data);
    } catch {} finally { setLoading(false); }
  };

  const fetchComments = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API_BASE}/api/reviews/admin/all`, authHeaders);
      setComments(r.data);
    } catch {} finally { setLoading(false); }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API_BASE}/api/products`);
      setProducts(Array.isArray(r.data) ? r.data : []);
    } catch {} finally { setLoading(false); }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API_BASE}/api/admin/users`, authHeaders);
      setUsers(r.data);
    } catch {} finally { setLoading(false); }
  };

  const updateOrderStatus = async (id, field, value) => {
    try {
      await axios.put(`${API_BASE}/api/orders/admin/${id}/status`,
        { [field]: value }, authHeaders);
      setOrders((prev) => prev.map((o) => o._id === id ? { ...o, [field]: value } : o));
    } catch { swError("Update Failed", "Could not update order status. Please try again."); }
  };

  const updatePaymentRecordStatus = async (id, status) => {
    try {
      await axios.put(
        `${API_BASE}/api/payment/admin/${id}/status`,
        { status },
        authHeaders
      );
      await fetchPayments();
      swSuccess("Payment Updated", `Payment marked as ${status.toUpperCase()}.`, 1600);
    } catch {
      swError("Update Failed", "Could not update payment status. Please try again.");
    }
  };

  const updateContactStatus = async (id, status) => {
    try {
      await axios.put(`${API_BASE}/api/contact/admin/${id}/status`,
        { status }, authHeaders);
      setContacts((prev) => prev.map((c) => c._id === id ? { ...c, status } : c));
    } catch { swError("Update Failed", "Could not update contact status. Please try again."); }
  };

  const toggleCommentVisibility = async (id, nextApproved) => {
    try {
      const r = await axios.put(
        `${API_BASE}/api/reviews/admin/${id}/status`,
        { isApproved: nextApproved },
        authHeaders
      );
      setComments((prev) =>
        prev.map((c) => (c._id === id ? r.data.review || { ...c, isApproved: nextApproved } : c))
      );
      swSuccess(
        "Comment Updated",
        nextApproved ? "Comment is now visible on About page." : "Comment hidden from About page.",
        1500
      );
    } catch {
      swError("Update Failed", "Could not update comment visibility. Please try again.");
    }
  };

  const deleteComment = async (id, authorName) => {
    const result = await swDeleteConfirm(`comment by "${authorName}"`);
    if (!result.isConfirmed) return;
    try {
      await axios.delete(`${API_BASE}/api/reviews/admin/${id}`, authHeaders);
      setComments((prev) => prev.filter((c) => c._id !== id));
      swSuccess("Deleted", "Comment removed permanently.", 1500);
    } catch {
      swError("Delete Failed", "Could not delete comment. Please try again.");
    }
  };

  const handleProductImageUpload = (e, onLoaded) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      swValidation("Please select a valid image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 600;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        if (onLoaded) {
          onLoaded(dataUrl);
        } else {
          setProductForm((prev) => ({ ...prev, image: dataUrl }));
        }
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const openEditProduct = (p) => {
    const isKnown = CATEGORY_LABELS.includes(p.category);
    setEditingProduct({
      _id: p._id,
      category: isKnown ? p.category : "__custom__",
      customCategory: isKnown ? "" : p.category || "",
      name: p.name || "",
      desc: p.desc || "",
      price: String(p.price ?? ""),
      image: p.image || "",
      inStock: p.inStock !== false,
    });
  };

  const handleSaveProductEdit = async () => {
    if (!editingProduct) return;
    const resolvedCategory =
      editingProduct.category === "__custom__"
        ? editingProduct.customCategory.trim()
        : editingProduct.category;
    const name = editingProduct.name.trim();
    const desc = editingProduct.desc.trim();
    const image = editingProduct.image.trim();
    const price = Number(editingProduct.price);

    if (!resolvedCategory || !name || !desc || !image || !Number.isFinite(price) || price <= 0) {
      swValidation("Please enter valid category, title, description, price, and image.");
      return;
    }
    if (!VALID_IMAGE_URL_RE.test(image)) {
      swValidation("Image must be an http/https URL, /path, or PNG/JPEG/WEBP/GIF upload.");
      return;
    }

    setSavingProductEdit(true);
    try {
      const r = await axios.put(
        `${API_BASE}/api/products/${editingProduct._id}`,
        {
          category: resolvedCategory,
          name,
          desc,
          price,
          image,
          inStock: editingProduct.inStock,
        },
        authHeaders
      );
      if (r.data?.product) {
        setProducts((prev) =>
          prev.map((item) => (item._id === editingProduct._id ? r.data.product : item))
        );
      }
      setEditingProduct(null);
      swSuccess("Product Updated", `"${name}" has been updated.`, 1500);
    } catch (err) {
      swError("Update Failed", err.response?.data?.message || "Could not update product.");
    } finally {
      setSavingProductEdit(false);
    }
  };

  const toggleProductStock = async (p) => {
    const nextInStock = p.inStock === false;
    try {
      const r = await axios.put(
        `${API_BASE}/api/products/${p._id}`,
        { inStock: nextInStock },
        authHeaders
      );
      if (r.data?.product) {
        setProducts((prev) =>
          prev.map((item) => (item._id === p._id ? r.data.product : item))
        );
      }
    } catch {
      swError("Update Failed", "Could not update stock status.");
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    const name = newAdmin.name.trim();
    const email = newAdmin.email.trim().toLowerCase();
    const password = newAdmin.password;

    if (!name || !email || !password) {
      swValidation("Name, email, and password are required.");
      return;
    }
    if (!isValidEmail(email)) {
      swValidation("Please enter a valid admin email address.");
      return;
    }
    if (password.length < 6) {
      swValidation("Password must be at least 6 characters long.");
      return;
    }

    setCreatingAdmin(true);
    try {
      await axios.post(
        `${API_BASE}/api/admin/create-admin`,
        { name, email, password },
        authHeaders
      );
      setNewAdmin({ name: "", email: "", password: "" });
      swSuccess("Admin Created 🔐", `${name} can now log in as admin.`, 1800);
    } catch (err) {
      swError("Failed", err.response?.data?.message || "Could not create admin account.");
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    const resolvedCategory =
      productForm.category === "__custom__"
        ? productForm.customCategory.trim()
        : productForm.category;
    const title = productForm.name.trim();
    const description = productForm.desc.trim();
    const image = productForm.image.trim();
    const price = Number(productForm.price);

    if (!resolvedCategory || !title || !description || !image || !productForm.price) {
      swValidation("Please fill in category, title, description, price, and image.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      swValidation("Price must be a valid positive number.");
      return;
    }
    if (!VALID_IMAGE_URL_RE.test(image)) {
      swValidation("Image must be an http/https URL, /path, or PNG/JPEG/WEBP/GIF upload.");
      return;
    }

    setAddingProduct(true);
    try {
      const r = await axios.post(
        `${API_BASE}/api/products`,
        {
          category: resolvedCategory,
          name: title,
          desc: description,
          price,
          image,
        },
        authHeaders
      );
      if (r.data?.product) {
        setProducts((prev) => [r.data.product, ...prev]);
      }
      setProductForm({
        category: CATEGORY_LABELS[0],
        customCategory: "",
        name: "",
        desc: "",
        price: "",
        image: "",
      });
      swSuccess("Product Added! 💊", `"${title}" is now live in ${resolvedCategory}.`, 1800);
    } catch (err) {
      swError("Add Failed", err.response?.data?.message || "Could not add product. Please try again.");
    } finally {
      setAddingProduct(false);
    }
  };

  const deleteProduct = async (id, productName) => {
    const result = await swDeleteConfirm(`product "${productName}"`);
    if (!result.isConfirmed) return;
    try {
      await axios.delete(`${API_BASE}/api/products/${id}`, authHeaders);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      swSuccess("Deleted", "Product removed.", 1500);
    } catch {
      swError("Delete Failed", "Could not delete product. Please try again.");
    }
  };

  const deleteUser = async (id, userName) => {
    const result = await swDeleteConfirm(`user "${userName}"`);
    if (!result.isConfirmed) return;
    try {
      await axios.delete(`${API_BASE}/api/admin/users/${id}`, authHeaders);
      setUsers((prev) => prev.filter((u) => u._id !== id));
    } catch { swError("Delete Failed", "Could not delete user. Please try again."); }
  };

  const handleLogout = () => {
    logout(); navigate("/");
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: <DashboardIcon /> },
    { id: "orders", label: "Orders", icon: <ShoppingCartIcon /> },
    { id: "payments", label: "Payments", icon: <PaymentIcon /> },
    { id: "contacts", label: "Contact Forms", icon: <ContactMailIcon /> },
    { id: "comments", label: "Comments", icon: <CommentIcon /> },
    { id: "products", label: "Products", icon: <Inventory2Icon /> },
    { id: "users", label: "Users", icon: <PeopleIcon /> },
  ];

  const STATUS_COLOR = {
    initiated: "info", pending: "warning", success: "success", paid: "success",
    failed: "error", refunded: "default"
  };

  const drawer = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", background: "#004d40", color: "white" }}>
      <Box sx={{ p: 2.5, textAlign: "center", flexShrink: 0 }}>
        <AdminPanelIcon />
        <Typography variant="h6" fontWeight={800} sx={{ mt: 1 }}>MediStore Admin</Typography>
        <Typography variant="caption" sx={{ color: "#80cbc4" }}>{user?.email}</Typography>
      </Box>
      <Divider sx={{ borderColor: "#00695c" }} />
      <List sx={{ flex: 1, overflowY: "auto", py: 1 }}>
        {navItems.map((item) => (
          <ListItem button key={item.id} onClick={() => { setTab(item.id); setMobileOpen(false); }}
            sx={{ mb: 0.5, mx: 1, borderRadius: 2, color: "white", width: "auto",
              bgcolor: tab === item.id ? "rgba(255,255,255,0.15)" : "transparent",
              "&:hover": { bgcolor: "rgba(255,255,255,0.1)" } }}>
            <ListItemIcon sx={{ color: tab === item.id ? "#80cbc4" : "rgba(255,255,255,0.7)", minWidth: 40 }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: tab === item.id ? 700 : 400 }} />
          </ListItem>
        ))}
      </List>
      <Box sx={{ p: 2, borderTop: "1px solid #00695c", flexShrink: 0 }}>
        <Button fullWidth startIcon={<LogoutIcon />} onClick={handleLogout}
          sx={{ color: "#ef9a9a", "&:hover": { bgcolor: "rgba(239,154,154,0.1)" } }}>
          Logout
        </Button>
      </Box>
    </Box>
  );

  const StatCard = ({ label, value, color, icon }) => (
    <Card sx={{ borderRadius: 3, boxShadow: "0 4px 16px rgba(0,0,0,0.1)", flex: 1, minWidth: 140 }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h4" fontWeight={800} sx={{ color, my: 0.5 }}>{value ?? "—"}</Typography>
        <Typography variant="h6">{icon}</Typography>
      </CardContent>
    </Card>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", background: "#f5f5f5" }}>
      {/* Sidebar desktop */}
      <Box sx={{ width: DRAWER_WIDTH, flexShrink: 0, display: { xs: "none", md: "block" } }}>
        <Box sx={{ width: DRAWER_WIDTH, position: "fixed", top: 0, bottom: 0 }}>{drawer}</Box>
      </Box>

      {/* Mobile Drawer */}
      <Drawer variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)}
        sx={{ display: { xs: "block", md: "none" }, "& .MuiDrawer-paper": { width: DRAWER_WIDTH } }}>
        {drawer}
      </Drawer>

      {/* Main Content */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        {/* Top Bar */}
        <AppBar position="sticky" sx={{ bgcolor: "white", color: "black", boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }}>
          <Toolbar>
            <IconButton sx={{ mr: 1, display: { md: "none" } }} onClick={() => setMobileOpen(true)}>
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" fontWeight={700} sx={{ textTransform: "capitalize" }}>
              {tab === "dashboard" ? "📊 Dashboard" : tab === "orders" ? "📦 Orders" :
               tab === "payments" ? "💳 Payments" :
               tab === "contacts" ? "📬 Contact Forms" :
               tab === "comments" ? "💬 Comments" :
               tab === "products" ? "💊 Products" : "👥 Users"}
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Avatar
              src={user?.profilePhoto || undefined}
              alt={user?.name}
              sx={{ bgcolor: "#00897b", width: 36, height: 36, fontSize: 14 }}
            >
              {user?.name?.[0]?.toUpperCase()}
            </Avatar>
          </Toolbar>
        </AppBar>

        <Box sx={{ p: { xs: 2, md: 3 } }}>
          {/* ---- Dashboard ---- */}
          {tab === "dashboard" && (
            <Box>
              <Typography variant="h5" fontWeight={800} sx={{ mb: 3 }}>
                Welcome back, {user?.name?.split(" ")[0]}! 👋
              </Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(3,1fr)", lg: "repeat(6,1fr)" }, gap: 2, mb: 4 }}>
                <StatCard label="Total Users" value={stats.totalUsers} color="#1976d2" icon="👥" />
                <StatCard label="Total Orders" value={stats.totalOrders} color="#00897b" icon="📦" />
                <StatCard label="New Messages" value={stats.newContacts} color="#f57c00" icon="📬" />
                <StatCard label="Comments" value={stats.totalReviews} color="#0097a7" icon="💬" />
                <StatCard label="Custom Products" value={stats.totalProducts} color="#2e7d32" icon="💊" />
                <StatCard label="Revenue (₹)" value={stats.totalRevenue} color="#7b1fa2" icon="💰" />
              </Box>
              <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
                {navItems.slice(1).map((item) => (
                  <Button key={item.id} variant="outlined" startIcon={item.icon}
                    onClick={() => setTab(item.id)}
                    sx={{ borderColor: "#00897b", color: "#00897b", borderRadius: 2,
                      "&:hover": { bgcolor: "#e0f2f1" } }}>
                    Manage {item.label}
                  </Button>
                ))}
              </Box>
            </Box>
          )}

          {/* ---- Orders ---- */}
          {tab === "orders" && (() => {
            const q = orderSearch.trim().toLowerCase();
            const filteredOrders = orders.filter((order) => {
              const matchesStatus = orderStatusFilter === "all" || order.orderStatus === orderStatusFilter;
              const matchesQuery =
                !q ||
                order._id.toLowerCase().includes(q) ||
                (order.user?.name || "").toLowerCase().includes(q) ||
                (order.user?.email || "").toLowerCase().includes(q);
              return matchesStatus && matchesQuery;
            });
            return (
            <Box>
              <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap" }}>
                <TextField
                  size="small"
                  placeholder="Search order ID, user name or email..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  sx={{ bgcolor: "white", minWidth: { xs: "100%", sm: 260 } }}
                />
                <TextField
                  select
                  size="small"
                  label="Order Status"
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  sx={{ bgcolor: "white", minWidth: 160 }}
                >
                  <MenuItem value="all">All Statuses</MenuItem>
                  {ORDER_STATUSES.map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </TextField>
              </Box>

              {loading ? <CircularProgress sx={{ color: "#00897b", mt: 4 }} /> : (
                <TableContainer component={Paper} sx={{ borderRadius: 3, overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: "#004d40" }}>
                      <TableRow>
                        {["Order ID", "User", "Items", "Total", "Payment", "Order Status", "Payment Status", "Date"].map((h) => (
                          <TableCell key={h} sx={{ color: "white", fontWeight: 700 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredOrders.map((order) => (
                        <TableRow key={order._id} hover>
                          <TableCell sx={{ fontSize: 11 }}>#{order._id.slice(-6).toUpperCase()}</TableCell>
                          <TableCell>
                            <Typography sx={{ fontSize: 12, fontWeight: 600 }}>{order.user?.name}</Typography>
                            <Typography sx={{ fontSize: 11, color: "#888" }}>{order.user?.email}</Typography>
                          </TableCell>
                          <TableCell sx={{ fontSize: 12 }}>{order.items.length} item(s)</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: "#00695c" }}>₹{order.totalAmount}</TableCell>
                          <TableCell><Chip label={order.paymentMethod.toUpperCase()} size="small" /></TableCell>
                          <TableCell>
                            <Select size="small" value={order.orderStatus} sx={{ fontSize: 12, minWidth: 110 }}
                              onChange={(e) => updateOrderStatus(order._id, "orderStatus", e.target.value)}>
                              {ORDER_STATUSES.map((s) => <MenuItem key={s} value={s} sx={{ fontSize: 12 }}>{s}</MenuItem>)}
                            </Select>
                          </TableCell>
                          <TableCell>
                            <Select size="small" value={order.paymentStatus} sx={{ fontSize: 12, minWidth: 95 }}
                              onChange={(e) => updateOrderStatus(order._id, "paymentStatus", e.target.value)}>
                              {PAYMENT_STATUSES.map((s) => <MenuItem key={s} value={s} sx={{ fontSize: 12 }}>{s}</MenuItem>)}
                            </Select>
                          </TableCell>
                          <TableCell sx={{ fontSize: 11 }}>
                            {new Date(order.createdAt).toLocaleDateString("en-IN")}
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredOrders.length === 0 && (
                        <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: "#888" }}>
                          No orders found
                        </TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
            );
          })()}

          {/* ---- Payments ---- */}
          {tab === "payments" && (() => {
            const pq = paymentSearch.trim().toLowerCase();
            const filteredPayments = payments.filter((p) => {
              const matchesStatus = paymentStatusFilter === "all" || p.status === paymentStatusFilter;
              const matchesQuery =
                !pq ||
                (p.transactionId || "").toLowerCase().includes(pq) ||
                (p.user?.name || "").toLowerCase().includes(pq) ||
                (p.user?.email || "").toLowerCase().includes(pq);
              return matchesStatus && matchesQuery;
            });
            return (
            <Box>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(5,1fr)" }, gap: 2, mb: 3 }}>
                <StatCard label="Collected (₹)" value={paymentSummary.totalCollected ?? 0} color="#00897b" icon="💰" />
                <StatCard label="Successful" value={paymentSummary.successCount ?? 0} color="#2e7d32" icon="✅" />
                <StatCard label="Pending / Init" value={paymentSummary.pendingCount ?? 0} color="#ed6c02" icon="⏳" />
                <StatCard label="Failed" value={paymentSummary.failedCount ?? 0} color="#d32f2f" icon="❌" />
                <StatCard label="Refunded" value={paymentSummary.refundedCount ?? 0} color="#616161" icon="↩️" />
              </Box>

              <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap" }}>
                <TextField
                  size="small"
                  placeholder="Search transaction ID or customer..."
                  value={paymentSearch}
                  onChange={(e) => setPaymentSearch(e.target.value)}
                  sx={{ bgcolor: "white", minWidth: { xs: "100%", sm: 260 } }}
                />
                <TextField
                  select
                  size="small"
                  label="Payment Status"
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value)}
                  sx={{ bgcolor: "white", minWidth: 160 }}
                >
                  <MenuItem value="all">All Statuses</MenuItem>
                  {["initiated", ...GATEWAY_PAYMENT_STATUSES].map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </TextField>
              </Box>

              {loading ? <CircularProgress sx={{ color: "#00897b", mt: 4 }} /> : (
                <TableContainer component={Paper} sx={{ borderRadius: 3, overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: "#004d40" }}>
                      <TableRow>
                        {["Transaction ID", "Order", "Customer", "Method", "Details", "Amount", "Status", "Action", "Date"].map((h) => (
                          <TableCell key={h} sx={{ color: "white", fontWeight: 700 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredPayments.map((p) => (
                        <TableRow key={p._id} hover>
                          <TableCell sx={{ fontSize: 11 }}>
                            <code>{p.transactionId}</code>
                          </TableCell>
                          <TableCell sx={{ fontSize: 11 }}>
                            #{p.order?._id ? p.order._id.slice(-6).toUpperCase() : "—"}
                          </TableCell>
                          <TableCell>
                            <Typography sx={{ fontSize: 12, fontWeight: 600 }}>{p.user?.name}</Typography>
                            <Typography sx={{ fontSize: 11, color: "#888" }}>{p.user?.email}</Typography>
                          </TableCell>
                          <TableCell>
                            <Chip label={p.method.toUpperCase()} size="small" />
                          </TableCell>
                          <TableCell sx={{ fontSize: 11, maxWidth: 180 }}>
                            {p.upiId && <span>{p.upiId}</span>}
                            {p.cardLast4 && <span>{p.cardNetwork || "Card"} •••• {p.cardLast4}</span>}
                            {p.method === "cod" && <span>Cash on Delivery</span>}
                            {p.failureReason && (
                              <Typography sx={{ fontSize: 11, color: "#c62828" }}>{p.failureReason}</Typography>
                            )}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 700, color: "#00695c" }}>₹{p.amount}</TableCell>
                          <TableCell>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                              <Chip label={p.status} color={STATUS_COLOR[p.status] || "default"} size="small" />
                              <Select
                                size="small"
                                value={GATEWAY_PAYMENT_STATUSES.includes(p.status) ? p.status : "pending"}
                                sx={{ fontSize: 12, minWidth: 95 }}
                                onChange={(e) => updatePaymentRecordStatus(p._id, e.target.value)}
                              >
                                {GATEWAY_PAYMENT_STATUSES.map((s) => (
                                  <MenuItem key={s} value={s} sx={{ fontSize: 12 }}>{s}</MenuItem>
                                ))}
                              </Select>
                            </Box>
                          </TableCell>
                          <TableCell>
                            {p.status === "success" && (
                              <Button
                                size="small"
                                variant="outlined"
                                color="warning"
                                sx={{ fontSize: 11 }}
                                onClick={() => updatePaymentRecordStatus(p._id, "refunded")}
                              >
                                Refund
                              </Button>
                            )}
                          </TableCell>
                          <TableCell sx={{ fontSize: 11 }}>
                            {new Date(p.createdAt).toLocaleDateString("en-IN")}
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredPayments.length === 0 && (
                        <TableRow><TableCell colSpan={9} align="center" sx={{ py: 4, color: "#888" }}>
                          No payment records found
                        </TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
            );
          })()}

          {/* ---- Contacts ---- */}
          {tab === "contacts" && (
            <Box>
              {loading ? <CircularProgress sx={{ color: "#00897b", mt: 4 }} /> : (
                <TableContainer component={Paper} sx={{ borderRadius: 3, overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: "#004d40" }}>
                      <TableRow>
                        {["Name", "Email", "Phone", "Message", "Status", "Date"].map((h) => (
                          <TableCell key={h} sx={{ color: "white", fontWeight: 700 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {contacts.map((c) => (
                        <TableRow key={c._id} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{c.name}</TableCell>
                          <TableCell sx={{ fontSize: 12 }}>{c.email}</TableCell>
                          <TableCell sx={{ fontSize: 12 }}>{c.phone || "—"}</TableCell>
                          <TableCell sx={{ fontSize: 12, maxWidth: 200 }}>
                            <Typography sx={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis",
                              display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                              {c.message}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Select size="small" value={c.status} sx={{ fontSize: 12, minWidth: 90 }}
                              onChange={(e) => updateContactStatus(c._id, e.target.value)}>
                              {CONTACT_STATUSES.map((s) => <MenuItem key={s} value={s} sx={{ fontSize: 12 }}>{s}</MenuItem>)}
                            </Select>
                          </TableCell>
                          <TableCell sx={{ fontSize: 11 }}>
                            {new Date(c.createdAt).toLocaleDateString("en-IN")}
                          </TableCell>
                        </TableRow>
                      ))}
                      {contacts.length === 0 && (
                        <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: "#888" }}>
                          No contact submissions
                        </TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}

          {/* ---- Comments ---- */}
          {tab === "comments" && (
            <Box>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3,1fr)" }, gap: 2, mb: 3 }}>
                <StatCard label="Total Comments" value={comments.length} color="#00897b" icon="💬" />
                <StatCard
                  label="Visible"
                  value={comments.filter((c) => c.isApproved !== false).length}
                  color="#2e7d32"
                  icon="✅"
                />
                <StatCard
                  label="Hidden"
                  value={comments.filter((c) => c.isApproved === false).length}
                  color="#d32f2f"
                  icon="🙈"
                />
              </Box>

              {loading ? <CircularProgress sx={{ color: "#00897b", mt: 4 }} /> : (
                <TableContainer component={Paper} sx={{ borderRadius: 3, overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: "#004d40" }}>
                      <TableRow>
                        {["Author", "Rating", "Comment", "Status", "Date", "Actions"].map((h) => (
                          <TableCell key={h} sx={{ color: "white", fontWeight: 700 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {comments.map((c) => {
                        const visible = c.isApproved !== false;
                        return (
                          <TableRow key={c._id} hover>
                            <TableCell>
                              <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{c.name}</Typography>
                              {c.user?.email && (
                                <Typography sx={{ fontSize: 11, color: "#888" }}>{c.user.email}</Typography>
                              )}
                            </TableCell>
                            <TableCell sx={{ fontSize: 13, whiteSpace: "nowrap" }}>
                              {"⭐".repeat(Math.min(5, Math.max(1, c.rating || 5)))} ({c.rating || 5})
                            </TableCell>
                            <TableCell sx={{ fontSize: 12, maxWidth: 320 }}>
                              <Typography sx={{ fontSize: 12, whiteSpace: "normal", wordBreak: "break-word" }}>
                                {c.comment}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={visible ? "Visible" : "Hidden"}
                                color={visible ? "success" : "default"}
                                size="small"
                              />
                            </TableCell>
                            <TableCell sx={{ fontSize: 11, whiteSpace: "nowrap" }}>
                              {new Date(c.createdAt).toLocaleDateString("en-IN")}
                            </TableCell>
                            <TableCell>
                              <Box sx={{ display: "flex", gap: 1, flexWrap: "nowrap" }}>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color={visible ? "warning" : "success"}
                                  onClick={() => toggleCommentVisibility(c._id, !visible)}
                                  sx={{ fontSize: 11 }}
                                >
                                  {visible ? "Hide" : "Show"}
                                </Button>
                                <Button
                                  size="small"
                                  color="error"
                                  variant="outlined"
                                  onClick={() => deleteComment(c._id, c.name)}
                                  sx={{ fontSize: 11 }}
                                >
                                  Delete
                                </Button>
                              </Box>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {comments.length === 0 && (
                        <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: "#888" }}>
                          No comments found
                        </TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}

          {/* ---- Products ---- */}
          {tab === "products" && (() => {
            const prodQ = productSearch.trim().toLowerCase();
            const filteredProductsList = products.filter(
              (p) =>
                !prodQ ||
                (p.name || "").toLowerCase().includes(prodQ) ||
                (p.category || "").toLowerCase().includes(prodQ) ||
                (p.desc || "").toLowerCase().includes(prodQ)
            );
            return (
            <Box>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)" }, gap: 2, mb: 3 }}>
                <StatCard label="Admin-Added Products" value={products.length} color="#00897b" icon="➕" />
                <StatCard label="Built-in Catalog" value={ALL_PRODUCTS.length} color="#1976d2" icon="💊" />
              </Box>

              <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: 3, mb: 3 }}>
                <Typography variant="h6" fontWeight={800} sx={{ color: "#00695c", mb: 2 }}>
                  ➕ Add New Product
                </Typography>
                <Box
                  component="form"
                  onSubmit={handleAddProduct}
                  sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}
                >
                  <TextField
                    select
                    label="Category"
                    size="small"
                    fullWidth
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  >
                    {CATEGORY_LABELS.map((cat) => (
                      <MenuItem key={cat} value={cat}>
                        {cat}
                      </MenuItem>
                    ))}
                    <MenuItem value="__custom__">+ Custom Category</MenuItem>
                  </TextField>

                  {productForm.category === "__custom__" ? (
                    <TextField
                      label="Custom Category Name"
                      size="small"
                      fullWidth
                      value={productForm.customCategory}
                      onChange={(e) => setProductForm({ ...productForm, customCategory: e.target.value })}
                    />
                  ) : (
                    <TextField
                      label="Product Title"
                      size="small"
                      fullWidth
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    />
                  )}

                  {productForm.category === "__custom__" && (
                    <TextField
                      label="Product Title"
                      size="small"
                      fullWidth
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    />
                  )}

                  <TextField
                    label="Price (₹)"
                    type="number"
                    size="small"
                    fullWidth
                    inputProps={{ min: 1, step: "any" }}
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  />

                  <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                    <TextField
                      label="Image URL or /path (e.g. /2.png)"
                      size="small"
                      fullWidth
                      value={productForm.image}
                      onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                    />
                    <Button variant="outlined" component="label" size="small" sx={{ whiteSpace: "nowrap", py: 0.9 }}>
                      Upload
                      <input type="file" hidden accept="image/*" onChange={handleProductImageUpload} />
                    </Button>
                  </Box>

                  <TextField
                    label="Description"
                    size="small"
                    fullWidth
                    multiline
                    rows={2}
                    sx={{ gridColumn: { md: "1 / -1" } }}
                    value={productForm.desc}
                    onChange={(e) => setProductForm({ ...productForm, desc: e.target.value })}
                  />

                  {productForm.image && (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2, gridColumn: { md: "1 / -1" } }}>
                      <img
                        src={productForm.image}
                        alt="Preview"
                        style={{
                          width: 64,
                          height: 64,
                          objectFit: "contain",
                          borderRadius: 8,
                          border: "1px solid #ddd",
                          background: "#f9f9f9",
                          padding: 4,
                        }}
                      />
                      <Typography variant="caption" color="text.secondary">
                        Image Preview
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ gridColumn: { md: "1 / -1" } }}>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={addingProduct}
                      sx={{ bgcolor: "#00897b", fontWeight: 700, px: 4, "&:hover": { bgcolor: "#00695c" } }}
                    >
                      {addingProduct ? "Adding..." : "➕ Add Product"}
                    </Button>
                  </Box>
                </Box>
              </Paper>

              <Box sx={{ mb: 2 }}>
                <TextField
                  size="small"
                  placeholder="Search added products by title, category, or description..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  sx={{ bgcolor: "white", minWidth: { xs: "100%", sm: 320 } }}
                />
              </Box>

              {loading ? <CircularProgress sx={{ color: "#00897b", mt: 4 }} /> : (
                <TableContainer component={Paper} sx={{ borderRadius: 3, overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: "#004d40" }}>
                      <TableRow>
                        {["Image", "Title", "Category", "Description", "Price", "Stock", "Added", "Actions"].map((h) => (
                          <TableCell key={h} sx={{ color: "white", fontWeight: 700 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredProductsList.map((p) => {
                        const inStock = p.inStock !== false;
                        return (
                        <TableRow key={p._id} hover>
                          <TableCell>
                            <img
                              src={p.image}
                              alt={p.name}
                              style={{ width: 44, height: 44, objectFit: "contain", borderRadius: 6, background: "#f8fffe" }}
                            />
                          </TableCell>
                          <TableCell sx={{ fontSize: 13, fontWeight: 600 }}>{p.name}</TableCell>
                          <TableCell><Chip label={p.category} size="small" /></TableCell>
                          <TableCell sx={{ fontSize: 12, maxWidth: 240 }}>{p.desc}</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: "#00695c" }}>₹{p.price}</TableCell>
                          <TableCell>
                            <Chip
                              label={inStock ? "In Stock" : "Out of Stock"}
                              color={inStock ? "success" : "error"}
                              size="small"
                              onClick={() => toggleProductStock(p)}
                              sx={{ cursor: "pointer" }}
                            />
                          </TableCell>
                          <TableCell sx={{ fontSize: 11, whiteSpace: "nowrap" }}>
                            {p.createdAt ? new Date(p.createdAt).toLocaleDateString("en-IN") : "—"}
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: "flex", gap: 1, flexWrap: "nowrap" }}>
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => openEditProduct(p)}
                                sx={{ fontSize: 11 }}
                              >
                                Edit
                              </Button>
                              <Button
                                size="small"
                                color="error"
                                variant="outlined"
                                onClick={() => deleteProduct(p._id, p.name)}
                                sx={{ fontSize: 11 }}
                              >
                                Delete
                              </Button>
                            </Box>
                          </TableCell>
                        </TableRow>
                        );
                      })}
                      {filteredProductsList.length === 0 && (
                        <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: "#888" }}>
                          No custom products added yet
                        </TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}

              <Dialog open={Boolean(editingProduct)} onClose={() => setEditingProduct(null)} maxWidth="sm" fullWidth>
                <DialogTitle sx={{ fontWeight: 800, color: "#00695c" }}>Edit Product</DialogTitle>
                <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "12px !important" }}>
                  {editingProduct && (
                    <>
                      <TextField
                        select
                        label="Category"
                        size="small"
                        fullWidth
                        value={editingProduct.category}
                        onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                      >
                        {CATEGORY_LABELS.map((cat) => (
                          <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                        ))}
                        <MenuItem value="__custom__">+ Custom Category</MenuItem>
                      </TextField>
                      {editingProduct.category === "__custom__" && (
                        <TextField
                          label="Custom Category Name"
                          size="small"
                          fullWidth
                          value={editingProduct.customCategory}
                          onChange={(e) => setEditingProduct({ ...editingProduct, customCategory: e.target.value })}
                        />
                      )}
                      <TextField
                        label="Product Title"
                        size="small"
                        fullWidth
                        value={editingProduct.name}
                        onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                      />
                      <TextField
                        label="Price (₹)"
                        type="number"
                        size="small"
                        fullWidth
                        inputProps={{ min: 1, step: "any" }}
                        value={editingProduct.price}
                        onChange={(e) => setEditingProduct({ ...editingProduct, price: e.target.value })}
                      />
                      <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                        <TextField
                          label="Image URL or /path"
                          size="small"
                          fullWidth
                          value={editingProduct.image}
                          onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                        />
                        <Button variant="outlined" component="label" size="small" sx={{ whiteSpace: "nowrap", py: 0.9 }}>
                          Upload
                          <input
                            type="file"
                            hidden
                            accept="image/*"
                            onChange={(e) =>
                              handleProductImageUpload(e, (dataUrl) =>
                                setEditingProduct((prev) => ({ ...prev, image: dataUrl }))
                              )
                            }
                          />
                        </Button>
                      </Box>
                      <TextField
                        label="Description"
                        size="small"
                        fullWidth
                        multiline
                        rows={2}
                        value={editingProduct.desc}
                        onChange={(e) => setEditingProduct({ ...editingProduct, desc: e.target.value })}
                      />
                      <FormControlLabel
                        control={
                          <Switch
                            checked={editingProduct.inStock}
                            onChange={(e) => setEditingProduct({ ...editingProduct, inStock: e.target.checked })}
                            color="success"
                          />
                        }
                        label={editingProduct.inStock ? "In Stock" : "Out of Stock"}
                      />
                    </>
                  )}
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                  <Button onClick={() => setEditingProduct(null)}>Cancel</Button>
                  <Button
                    variant="contained"
                    disabled={savingProductEdit}
                    onClick={handleSaveProductEdit}
                    sx={{ bgcolor: "#00897b", "&:hover": { bgcolor: "#00695c" } }}
                  >
                    {savingProductEdit ? "Saving..." : "Save Changes"}
                  </Button>
                </DialogActions>
              </Dialog>
            </Box>
            );
          })()}

          {/* ---- Users ---- */}
          {tab === "users" && (() => {
            const uq = userSearch.trim().toLowerCase();
            const filteredUsers = users.filter(
              (u) =>
                !uq ||
                (u.name || "").toLowerCase().includes(uq) ||
                (u.email || "").toLowerCase().includes(uq)
            );
            return (
            <Box>
              <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: 3, mb: 3 }}>
                <Typography variant="subtitle1" fontWeight={800} sx={{ color: "#00695c", mb: 2 }}>
                  🔐 Create New Admin Account
                </Typography>
                <Box
                  component="form"
                  onSubmit={handleCreateAdmin}
                  sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr auto" }, gap: 2, alignItems: "center" }}
                >
                  <TextField
                    label="Admin Name"
                    size="small"
                    fullWidth
                    value={newAdmin.name}
                    onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                  />
                  <TextField
                    label="Admin Email"
                    type="email"
                    size="small"
                    fullWidth
                    value={newAdmin.email}
                    onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                  />
                  <PasswordField
                    label="Password (6+ chars)"
                    size="small"
                    fullWidth
                    value={newAdmin.password}
                    onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={creatingAdmin}
                    sx={{ bgcolor: "#00897b", fontWeight: 700, px: 3, py: 1, "&:hover": { bgcolor: "#00695c" } }}
                  >
                    {creatingAdmin ? "Creating..." : "Create Admin"}
                  </Button>
                </Box>
              </Paper>

              <Box sx={{ mb: 2 }}>
                <TextField
                  size="small"
                  placeholder="Search customers by name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  sx={{ bgcolor: "white", minWidth: { xs: "100%", sm: 280 } }}
                />
              </Box>

              {loading ? <CircularProgress sx={{ color: "#00897b", mt: 4 }} /> : (
                <TableContainer component={Paper} sx={{ borderRadius: 3, overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: "#004d40" }}>
                      <TableRow>
                        {["Name", "Email", "Role", "Joined", "Actions"].map((h) => (
                          <TableCell key={h} sx={{ color: "white", fontWeight: 700 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredUsers.map((u) => (
                        <TableRow key={u._id} hover>
                          <TableCell>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                              <Avatar
                                src={u.profilePhoto || undefined}
                                alt={u.name}
                                sx={{ width: 28, height: 28, fontSize: 12, bgcolor: "#00897b" }}
                              >
                                {u.name?.[0]?.toUpperCase()}
                              </Avatar>
                              <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{u.name}</Typography>
                            </Box>
                          </TableCell>
                          <TableCell sx={{ fontSize: 12 }}>{u.email}</TableCell>
                          <TableCell><Chip label={u.role} color={u.role === "admin" ? "error" : "default"} size="small" /></TableCell>
                          <TableCell sx={{ fontSize: 12 }}>{new Date(u.createdAt).toLocaleDateString("en-IN")}</TableCell>
                          <TableCell>
                            <Button size="small" color="error" variant="outlined"
                              onClick={() => deleteUser(u._id, u.name)} sx={{ fontSize: 11 }}>
                              Delete
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredUsers.length === 0 && (
                        <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4, color: "#888" }}>
                          No users found
                        </TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
            );
          })()}
        </Box>
      </Box>
    </Box>
  );
}

// Inline admin icon component
function AdminPanelIcon() {
  return (
    <Box sx={{ width: 52, height: 52, bgcolor: "rgba(255,255,255,0.15)", borderRadius: "50%",
      display: "flex", alignItems: "center", justifyContent: "center", mx: "auto" }}>
      <Typography sx={{ fontSize: 24 }}>🏥</Typography>
    </Box>
  );
}
