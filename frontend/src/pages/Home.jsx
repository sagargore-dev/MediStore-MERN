import React, { useState, useEffect, useMemo } from "react";
import {
  Box, Card, CardActions, CardContent, Button, Typography, Chip,
  Dialog, DialogContent, DialogActions, IconButton
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import CloseIcon from "@mui/icons-material/Close";
import HomeNavbar from "../components/HomeNavbar";
import { ALL_PRODUCTS, CATEGORIES, PRODUCT_MAP, fetchCustomProducts } from "../data/Products.js";
import Slider from "react-slick";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { API_BASE } from "../utils/api.jsx";
import { swCartAdded, swLoginRequired } from "../utils/swal.jsx";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "./Home.css";

const sliderSettings = {
  dots: true,
  infinite: true,
  speed: 500,
  autoplay: true,
  autoplaySpeed: 3000,
  slidesToShow: 1,
  slidesToScroll: 1,
};

export default function Home() {
  const { addToCart, isAuthenticated, user, token, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchFilter, setSearchFilter] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalQty, setModalQty] = useState(1);
  const [customProducts, setCustomProducts] = useState([]);

  useEffect(() => {
    fetchCustomProducts(API_BASE, axios).then(setCustomProducts);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const s = params.get("search") || "";
    setSearchFilter(s.toLowerCase());
  }, [location.search]);

  const combinedProducts = useMemo(
    () => [...customProducts, ...ALL_PRODUCTS],
    [customProducts]
  );

  const categorySections = useMemo(() => {
    const baseSections = CATEGORIES.map((cat) => {
      const staticItems = cat.ids.map((id) => PRODUCT_MAP[id]).filter(Boolean);
      const dynamicItems = customProducts.filter((p) => p.category === cat.label);
      return {
        label: cat.label,
        items: [...dynamicItems, ...staticItems],
      };
    });

    const knownLabels = new Set(CATEGORIES.map((c) => c.label));
    const extraGroups = {};
    customProducts.forEach((p) => {
      if (!knownLabels.has(p.category)) {
        if (!extraGroups[p.category]) extraGroups[p.category] = [];
        extraGroups[p.category].push(p);
      }
    });

    const extraSections = Object.entries(extraGroups).map(([label, items]) => ({
      label,
      items,
    }));

    return [...baseSections, ...extraSections];
  }, [customProducts]);

  const handleBuyNow = (product, qty = 1) => {
    if (product.inStock === false) return;
    if (!isAuthenticated) {
      if (user || token) logout();
      swLoginRequired(() => navigate("/login"));
      return;
    }
    addToCart(
      { productId: product.id, name: product.name, image: product.image, price: product.price, desc: product.desc },
      qty
    );
    setSelectedProduct(null);
    swCartAdded(product.name, () => navigate("/cart"));
  };

  const openProductModal = (product) => {
    setSelectedProduct(product);
    setModalQty(1);
  };

  const visibleCategorySections = useMemo(() => {
    if (selectedCategory === "All") return categorySections;
    return categorySections.filter((c) => c.label === selectedCategory);
  }, [categorySections, selectedCategory]);

  // Filter products based on search
  const filteredProducts = searchFilter
    ? combinedProducts.filter(
        (p) =>
          p.name.toLowerCase().includes(searchFilter) ||
          p.desc.toLowerCase().includes(searchFilter)
      )
    : null;

  const ProductCard = ({ product }) => {
    const outOfStock = product.inStock === false;
    return (
    <Card sx={{
      mx: "auto",
      width: "100%",
      display: "flex",
      flexDirection: "column",
      height: "100%",
    }} className="box">

      {/* Fixed-height image area (click to view details) */}
      <Box
        onClick={() => openProductModal(product)}
        sx={{
        height: { xs: 100, sm: 130, md: 140 },
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f8fffe",
        borderBottom: "1px solid #f0f0f0",
        overflow: "hidden",
        p: { xs: 0.5, sm: 1 },
        cursor: "pointer",
        position: "relative",
      }}>
        {outOfStock && (
          <Chip
            label="Out of Stock"
            color="error"
            size="small"
            sx={{ position: "absolute", top: 6, right: 6, fontSize: 10, height: 20 }}
          />
        )}
        <img
          src={product.image}
          alt={product.name}
          width="120"
          height="120"
          loading="lazy"
          decoding="async"
          style={{ maxHeight: "100%", maxWidth: "100%", width: "auto", height: "auto", objectFit: "contain" }}
        />
      </Box>

      {/* Content */}
      <CardContent
        onClick={() => openProductModal(product)}
        sx={{
        pb: 0,
        flexGrow: 1,
        display: "flex",
        flexDirection: "column",
        cursor: "pointer",
        p: { xs: "8px !important", sm: "12px !important", md: "16px !important" },
      }}>
        <Typography gutterBottom variant="h6" className="h3"
          sx={{ fontSize: { xs: "11px !important", sm: "13px !important", md: "14px !important" } }}>
          {product.name}
        </Typography>
        <Typography variant="body2" sx={{
          color: "text.secondary",
          fontSize: { xs: "10px", sm: "11px", md: "12px" },
          mb: 0.5,
          flexGrow: 1,
          display: { xs: "none", sm: "block" },   /* hide desc on mobile to save space */
        }}>
          {product.desc}
        </Typography>
        <Typography sx={{
          fontWeight: "bold",
          color: "#00695c",
          fontSize: { xs: "13px", sm: "14px", md: "16px" },
          mt: "auto",
        }}>
          ₹{product.price}
        </Typography>
      </CardContent>

      {/* Button always at bottom */}
      <CardActions sx={{ p: { xs: "6px !important", sm: "10px !important", md: "12px !important" }, pt: "4px !important" }}>
        <Button
          fullWidth
          size="small"
          variant="contained"
          disabled={outOfStock}
          sx={{
            bgcolor: "#00897b",
            "&:hover": { bgcolor: "#00695c" },
            borderRadius: { xs: 1.5, sm: 2 },
            textTransform: "none",
            fontWeight: 700,
            fontSize: { xs: "11px", sm: "13px" },
            py: { xs: 0.5, sm: 0.8 },
          }}
          onClick={() => handleBuyNow(product)}
        >
          {outOfStock ? "Out of Stock" : "🛒 Buy Now"}
        </Button>
      </CardActions>
    </Card>
    );
  };

  return (
    <>
      <HomeNavbar />

      <Box sx={{ width: "100%", minHeight: "100vh", p: 0 }}>

        {/* Show search results if filtering */}
        {searchFilter ? (
          <Box sx={{ p: { xs: 2, md: 4 } }}>
            <Typography variant="h5" sx={{ mb: 3, fontWeight: 700 }}>
              Search results for: <Chip label={searchFilter} color="primary" size="small" />
            </Typography>
            {filteredProducts.length === 0 ? (
              <Typography sx={{ color: "#666" }}>No products found for "{searchFilter}"</Typography>
            ) : (
              <div className="services-boxs">
                {filteredProducts.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            )}
          </Box>
        ) : (
          <>
            {/* Banner Slider */}
            <Slider {...sliderSettings} className="banner-slider">
              <div><img src="/2 (1).png" alt="MediStore Medicines Banner" width="1249" height="302" fetchPriority="high" className="banner-img" /></div>
              <div><img src="/2 (2).png" alt="MediStore Healthcare Offers" width="1255" height="302" loading="lazy" decoding="async" className="banner-img" /></div>
              <div><img src="/2 (3).png" alt="MediStore Fast Delivery" width="1253" height="308" loading="lazy" decoding="async" className="banner-img" /></div>
            </Slider>

            {/* Hero Section */}
            <div className="head">
              <div className="head-text">
                <h1>Your Health, Our Priority</h1>
                <p className="price">
                  Order Medicines, Health Care Products, and more — all from your trusted
                  <strong> MediStore</strong>
                </p>
              </div>
              <img src="/1.jpg" alt="MediStore" width="450" height="300" fetchPriority="high" decoding="async" />
            </div>

            {/* Category Filter Chips */}
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", px: { xs: 1.5, md: 5 }, pt: 3 }}>
              {["All", ...categorySections.map((c) => c.label)].map((label) => {
                const active = selectedCategory === label;
                return (
                  <Chip
                    key={label}
                    label={label}
                    clickable
                    onClick={() => setSelectedCategory(label)}
                    sx={{
                      fontWeight: 700,
                      bgcolor: active ? "#00897b" : "white",
                      color: active ? "white" : "#00695c",
                      border: "1px solid #00897b",
                      "&:hover": { bgcolor: active ? "#00695c" : "#e0f2f1" },
                    }}
                  />
                );
              })}
            </Box>

            {/* Product Categories */}
            {visibleCategorySections.map((cat) => (
              <div className="services" key={cat.label}>
                <h2>{cat.label}:</h2>
                <div className="services-boxs">
                  {cat.items.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
      </Box>

      {/* Product Detail Modal */}
      <Dialog open={Boolean(selectedProduct)} onClose={() => setSelectedProduct(null)} maxWidth="xs" fullWidth>
        {selectedProduct && (
          <>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", px: 2.5, pt: 2 }}>
              <Chip
                label={selectedProduct.inStock === false ? "Out of Stock" : "In Stock"}
                color={selectedProduct.inStock === false ? "error" : "success"}
                size="small"
              />
              <IconButton size="small" onClick={() => setSelectedProduct(null)}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
            <DialogContent sx={{ textAlign: "center", pt: 1 }}>
              <Box sx={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center", bgcolor: "#f8fffe", borderRadius: 2, p: 2, mb: 2 }}>
                <img src={selectedProduct.image} alt={selectedProduct.name} style={{ maxHeight: "100%", maxWidth: "100%", objectFit: "contain" }} />
              </Box>
              <Typography variant="h6" fontWeight={800} sx={{ mb: 0.5 }}>
                {selectedProduct.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {selectedProduct.desc}
              </Typography>
              <Typography variant="h5" fontWeight={800} sx={{ color: "#00695c", mb: 2 }}>
                ₹{selectedProduct.price * modalQty}
                {modalQty > 1 && (
                  <Typography component="span" sx={{ fontSize: 13, color: "#666", ml: 1 }}>
                    (₹{selectedProduct.price} each)
                  </Typography>
                )}
              </Typography>
              {selectedProduct.inStock !== false && (
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5 }}>
                  <IconButton size="small" onClick={() => setModalQty((q) => Math.max(1, q - 1))} sx={{ border: "1px solid #ccc" }}>
                    <RemoveIcon fontSize="small" />
                  </IconButton>
                  <Typography fontWeight={700} sx={{ minWidth: 24 }}>{modalQty}</Typography>
                  <IconButton size="small" onClick={() => setModalQty((q) => Math.min(20, q + 1))} sx={{ border: "1px solid #ccc" }}>
                    <AddIcon fontSize="small" />
                  </IconButton>
                </Box>
              )}
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button
                fullWidth
                variant="contained"
                disabled={selectedProduct.inStock === false}
                onClick={() => handleBuyNow(selectedProduct, modalQty)}
                sx={{ bgcolor: "#00897b", fontWeight: 700, py: 1.1, "&:hover": { bgcolor: "#00695c" } }}
              >
                {selectedProduct.inStock === false ? "Out of Stock" : `🛒 Buy Now (${modalQty})`}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      <Footer />
    </>
  );
}
