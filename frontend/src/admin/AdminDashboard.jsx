import React, { useState, useEffect } from "react";
import {
  Box, Typography, Card, CardContent, Drawer, List, ListItem,
  ListItemIcon, ListItemText, AppBar, Toolbar, IconButton,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Chip, Select, MenuItem, Button, CircularProgress,
  Avatar, Divider
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import PaymentIcon from "@mui/icons-material/Payment";
import ContactMailIcon from "@mui/icons-material/ContactMail";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import axios from "axios";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import { swError, swDeleteConfirm, swSuccess } from "../utils/swal.jsx";
import { API_BASE, ADMIN_BASE_PATH } from "../utils/api.jsx";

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
    { id: "users", label: "Users", icon: <PeopleIcon /> },
  ];

  const STATUS_COLOR = {
    initiated: "info", pending: "warning", success: "success", paid: "success",
    failed: "error", refunded: "default"
  };

  const drawer = (
    <Box sx={{ height: "100%", background: "#004d40", color: "white" }}>
      <Box sx={{ p: 3, textAlign: "center" }}>
        <AdminPanelIcon />
        <Typography variant="h6" fontWeight={800} sx={{ mt: 1 }}>MediStore Admin</Typography>
        <Typography variant="caption" sx={{ color: "#80cbc4" }}>{user?.email}</Typography>
      </Box>
      <Divider sx={{ borderColor: "#00695c" }} />
      <List>
        {navItems.map((item) => (
          <ListItem button key={item.id} onClick={() => { setTab(item.id); setMobileOpen(false); }}
            sx={{ mb: 0.5, mx: 1, borderRadius: 2, color: "white",
              bgcolor: tab === item.id ? "rgba(255,255,255,0.15)" : "transparent",
              "&:hover": { bgcolor: "rgba(255,255,255,0.1)" } }}>
            <ListItemIcon sx={{ color: tab === item.id ? "#80cbc4" : "rgba(255,255,255,0.7)", minWidth: 40 }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: tab === item.id ? 700 : 400 }} />
          </ListItem>
        ))}
      </List>
      <Box sx={{ position: "absolute", bottom: 0, left: 0, right: 0, p: 2 }}>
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
               tab === "contacts" ? "📬 Contact Forms" : "👥 Users"}
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Avatar sx={{ bgcolor: "#00897b", width: 36, height: 36, fontSize: 14 }}>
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
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4,1fr)" }, gap: 2, mb: 4 }}>
                <StatCard label="Total Users" value={stats.totalUsers} color="#1976d2" icon="👥" />
                <StatCard label="Total Orders" value={stats.totalOrders} color="#00897b" icon="📦" />
                <StatCard label="New Messages" value={stats.newContacts} color="#f57c00" icon="📬" />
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
          {tab === "orders" && (
            <Box>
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
                      {orders.map((order) => (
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
                      {orders.length === 0 && (
                        <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: "#888" }}>
                          No orders found
                        </TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}

          {/* ---- Payments ---- */}
          {tab === "payments" && (
            <Box>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(5,1fr)" }, gap: 2, mb: 3 }}>
                <StatCard label="Collected (₹)" value={paymentSummary.totalCollected ?? 0} color="#00897b" icon="💰" />
                <StatCard label="Successful" value={paymentSummary.successCount ?? 0} color="#2e7d32" icon="✅" />
                <StatCard label="Pending / Init" value={paymentSummary.pendingCount ?? 0} color="#ed6c02" icon="⏳" />
                <StatCard label="Failed" value={paymentSummary.failedCount ?? 0} color="#d32f2f" icon="❌" />
                <StatCard label="Refunded" value={paymentSummary.refundedCount ?? 0} color="#616161" icon="↩️" />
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
                      {payments.map((p) => (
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
                      {payments.length === 0 && (
                        <TableRow><TableCell colSpan={9} align="center" sx={{ py: 4, color: "#888" }}>
                          No payment records found
                        </TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}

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

          {/* ---- Users ---- */}
          {tab === "users" && (
            <Box>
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
                      {users.map((u) => (
                        <TableRow key={u._id} hover>
                          <TableCell>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                              <Avatar sx={{ width: 28, height: 28, fontSize: 12, bgcolor: "#00897b" }}>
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
                      {users.length === 0 && (
                        <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4, color: "#888" }}>
                          No users found
                        </TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}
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
