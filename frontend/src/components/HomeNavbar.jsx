import React, { useState, useRef, useEffect } from "react";
import {
  AppBar, Toolbar, IconButton, Button, Box, Drawer,
  List, ListItem, ListItemText, TextField, Avatar,
  MenuItem, Paper, Badge
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import SearchIcon from "@mui/icons-material/Search";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { swLogout, swLoginRequired } from "../utils/swal.jsx";
import axios from "axios";
import { API_BASE } from "../utils/api.jsx";
import { ALL_PRODUCTS, fetchCustomProducts } from "../data/Products.js";

export { ALL_PRODUCTS };

export default function HomeNavbar() {
  const { user, isAuthenticated, logout, cartCount } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [customProducts, setCustomProducts] = useState([]);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    fetchCustomProducts(API_BASE, axios).then(setCustomProducts);
  }, []);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const navigate = useNavigate();

  const menuItems = [
    { label: "Home", path: "/" },
    { label: "About", path: "/about" },
    { label: "Services", path: "/services" },
    { label: "Contact", path: "/contact" },
  ];

  // Search logic
  const handleSearch = (value) => {
    setSearchQuery(value);
    if (!value.trim()) { setSearchResults([]); setShowResults(false); return; }
    const pool = [...customProducts, ...ALL_PRODUCTS];
    const results = pool.filter((p) =>
      p.name.toLowerCase().includes(value.toLowerCase()) ||
      p.desc.toLowerCase().includes(value.toLowerCase())
    );
    setSearchResults(results);
    setShowResults(true);
  };

  const handleSearchSubmit = () => {
    if (searchQuery.trim()) {
      navigate(`/?search=${encodeURIComponent(searchQuery)}`);
      setShowResults(false);
    }
  };

  // Close user menu on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    swLogout();
    navigate("/");
  };

  const handleSwitchAccount = () => {
    setUserMenuOpen(false);
    logout();
    navigate("/login");
  };

  const handleOrdersClick = () => {
    if (!isAuthenticated) {
      swLoginRequired(() => navigate("/login"));
      return;
    }
    navigate("/orders");
  };

  const shortName = user?.name?.split(" ")[0] || "";

  return (
    <>
      <AppBar position="sticky" sx={{ backgroundColor: "aquamarine", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}>
        <Toolbar sx={{ gap: { xs: 0.5, sm: 1 }, px: { xs: 1, sm: 2 }, minHeight: { xs: "56px !important", sm: "64px !important" } }}>

          {/* Mobile Hamburger */}
          <IconButton
            aria-label="Open navigation menu"
            sx={{ display: { md: "none" }, color: "black", p: { xs: 0.5, sm: 1 } }}
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon />
          </IconButton>

          {/* Logo */}
          <Link to="/" aria-label="MediStore Home">
            <img
              src="/logo.png"
              alt="MediStore"
              width="80"
              height="28"
              style={{ width: "80px", height: "auto", marginRight: "8px", display: "block" }}
            />
          </Link>

          {/* Desktop Nav Links */}
          <Box sx={{ display: { xs: "none", md: "flex" }, gap: 1 }}>
            {menuItems.map((item) => (
              <Button key={item.label} component={Link} to={item.path}
                sx={{ color: "black", fontWeight: 600, textTransform: "none", fontSize: "15px" }}>
                {item.label}
              </Button>
            ))}
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          {/* Search Bar — hidden on xs, visible sm+ */}
          <Box sx={{ position: "relative", display: { xs: "none", sm: "flex" }, alignItems: "center" }}>
            <TextField
              size="small"
              placeholder="Search medicines..."
              inputProps={{ "aria-label": "Search medicines" }}
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearchSubmit()}
              onFocus={() => searchResults.length > 0 && setShowResults(true)}
              sx={{
                backgroundColor: "white", borderRadius: 2,
                width: { sm: "160px", md: "240px" },
                "& .MuiOutlinedInput-root": { borderRadius: 2 },
                "& .MuiInputBase-input": { fontSize: "13px", py: "6px" },
              }}
            />
            <IconButton aria-label="Search" sx={{ color: "black", p: 0.8 }} onClick={handleSearchSubmit}>
              <SearchIcon fontSize="small" />
            </IconButton>

            {/* Dropdown results */}
            {showResults && searchResults.length > 0 && (
              <Paper sx={{
                position: "absolute", top: "44px", left: 0,
                width: "300px", zIndex: 9999, maxHeight: "320px", overflowY: "auto",
                boxShadow: "0 4px 20px rgba(0,0,0,0.2)"
              }}>
                {searchResults.map((p) => (
                  <Box key={p.id}
                    onClick={() => {
                      navigate(`/?search=${encodeURIComponent(p.name)}`);
                      setSearchQuery(p.name);
                      setShowResults(false);
                    }}
                    sx={{
                      display: "flex", alignItems: "center", gap: 1.5, p: 1.5,
                      cursor: "pointer", "&:hover": { backgroundColor: "#f0fdf4" },
                      borderBottom: "1px solid #eee"
                    }}>
                    <img src={p.image} alt={p.name}
                      style={{ width: 40, height: 40, objectFit: "contain", borderRadius: 4 }} />
                    <Box>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                      <div style={{ fontSize: 12, color: "#666" }}>₹{p.price}</div>
                    </Box>
                  </Box>
                ))}
              </Paper>
            )}
          </Box>

          {/* Mobile search icon only */}
          <IconButton
            aria-label="Search medicines"
            sx={{ display: { xs: "flex", sm: "none" }, color: "black", p: 0.5 }}
            onClick={() => navigate("/?search=")}
          >
            <SearchIcon fontSize="small" />
          </IconButton>

          {/* Cart Icon */}
          <IconButton
            aria-label={`Shopping cart with ${cartCount} items`}
            component={Link}
            to="/cart"
            sx={{ color: "black", p: { xs: 0.5, sm: 1 } }}
          >
            <Badge badgeContent={cartCount} color="error">
              <ShoppingCartIcon sx={{ fontSize: { xs: 22, sm: 24 } }} />
            </Badge>
          </IconButton>

          {/* My Orders (separate button next to Cart) */}
          <Button
            onClick={handleOrdersClick}
            aria-label="My Orders"
            sx={{
              color: "black",
              fontWeight: 700,
              textTransform: "none",
              backgroundColor: "rgba(0,0,0,0.06)",
              borderRadius: 3,
              px: { xs: 1, sm: 1.5 },
              py: { xs: 0.6, sm: 0.7 },
              minWidth: 0,
              fontSize: { xs: "13px", sm: "14px" },
              whiteSpace: "nowrap",
              display: "inline-flex",
              alignItems: "center",
              gap: { xs: 0, sm: 0.6 },
              "&:hover": { backgroundColor: "rgba(0,0,0,0.12)" },
            }}
          >
            <Inventory2OutlinedIcon sx={{ fontSize: { xs: 22, sm: 24 } }} />
            <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
              My Orders
            </Box>
          </Button>

          {/* Dynamic Login / User Button */}
          {isAuthenticated ? (
            <Box ref={userMenuRef} sx={{ position: "relative" }}>
              <Button
                onClick={() => setUserMenuOpen((v) => !v)}
                sx={{
                  color: "black", fontWeight: 700, textTransform: "none",
                  backgroundColor: "rgba(0,0,0,0.08)", borderRadius: 3,
                  px: { xs: 1, sm: 2 }, minWidth: 0,
                  "&:hover": { backgroundColor: "rgba(0,0,0,0.14)" }
                }}
                startIcon={
                  <Avatar
                    src={user?.profilePhoto || undefined}
                    alt={shortName}
                    sx={{ width: 26, height: 26, fontSize: 12, bgcolor: "#00897b" }}
                  >
                    {shortName[0]?.toUpperCase()}
                  </Avatar>
                }
              >
                <Box sx={{ display: { xs: "none", sm: "block" }, maxWidth: 80,
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {shortName}
                </Box>
              </Button>
              {userMenuOpen && (
                <Paper sx={{
                  position: "absolute", right: 0, top: "48px", width: 180, zIndex: 9999,
                  boxShadow: "0 4px 20px rgba(0,0,0,0.2)", borderRadius: 2
                }}>
                  <MenuItem onClick={() => { navigate("/profile"); setUserMenuOpen(false); }}
                    sx={{ fontSize: 14 }}>👤 Edit Profile</MenuItem>
                  <MenuItem onClick={handleSwitchAccount} sx={{ fontSize: 14 }}>🔄 Switch Account</MenuItem>
                  <MenuItem onClick={handleLogout} sx={{ fontSize: 14, color: "red" }}>🚪 Log Out</MenuItem>
                </Paper>
              )}
            </Box>
          ) : (
            <Button
              component={Link} to="/login"
              variant="contained"
              sx={{
                bgcolor: "#00897b", color: "white", borderRadius: 3,
                textTransform: "none", fontWeight: 700,
                ml: 0.5, px: { xs: 1.5, sm: 2 }, fontSize: { xs: "13px", sm: "14px" },
                "&:hover": { bgcolor: "#00695c" }
              }}
            >
              Login
            </Button>
          )}
        </Toolbar>
      </AppBar>

      {/* Mobile Drawer */}
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: 260, pt: 2 }}>
          <Box sx={{ p: 2, mb: 1 }}>
            <img src="/logo.png" alt="MediStore" style={{ width: 90 }} />
          </Box>

          {/* Mobile search inside drawer */}
          <Box sx={{ px: 2, pb: 1 }}>
            <TextField
              size="small" fullWidth
              placeholder="Search medicines..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSearchSubmit();
                  setDrawerOpen(false);
                }
              }}
              InputProps={{
                endAdornment: (
                  <IconButton size="small" onClick={() => { handleSearchSubmit(); setDrawerOpen(false); }}>
                    <SearchIcon fontSize="small" />
                  </IconButton>
                )
              }}
              sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
            />
          </Box>

          <List>
            {menuItems.map((item) => (
              <ListItem button key={item.label} component={Link} to={item.path}
                onClick={() => setDrawerOpen(false)}
                sx={{ "&:hover": { backgroundColor: "#e0f2f1" } }}>
                <ListItemText primary={item.label} />
              </ListItem>
            ))}
            <ListItem button component={Link} to="/cart" onClick={() => setDrawerOpen(false)}>
              <ListItemText primary={`🛒 Cart (${cartCount})`} />
            </ListItem>
            {isAuthenticated ? (
              <>
                <ListItem button component={Link} to="/profile" onClick={() => setDrawerOpen(false)}>
                  <ListItemText primary="👤 Edit Profile" />
                </ListItem>
                <ListItem button component={Link} to="/orders" onClick={() => setDrawerOpen(false)}>
                  <ListItemText primary="📦 My Orders" />
                </ListItem>
                <ListItem button onClick={() => { handleLogout(); setDrawerOpen(false); }}>
                  <ListItemText primary="🚪 Logout" primaryTypographyProps={{ color: "red" }} />
                </ListItem>
              </>
            ) : (
              <ListItem button component={Link} to="/login" onClick={() => setDrawerOpen(false)}>
                <ListItemText primary="Login" />
              </ListItem>
            )}
          </List>
        </Box>
      </Drawer>
    </>
  );
}
