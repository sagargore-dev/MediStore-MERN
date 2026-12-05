import React, { useState, useEffect } from "react";
import { Box, Card, CardActions, CardContent, CardMedia, Button, Typography, Chip } from "@mui/material";
import HomeNavbar from "../components/HomeNavbar";
import { ALL_PRODUCTS, CATEGORIES, PRODUCT_MAP } from "../data/Products.js";
import Slider from "react-slick";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate, useLocation } from "react-router-dom";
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

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const s = params.get("search") || "";
    setSearchFilter(s.toLowerCase());
  }, [location.search]);

  const handleBuyNow = (product) => {
    if (!isAuthenticated) {
      if (user || token) logout();
      swLoginRequired(() => navigate("/login"));
      return;
    }
    addToCart({ productId: product.id, name: product.name, image: product.image, price: product.price, desc: product.desc });
    swCartAdded(product.name, () => navigate("/cart"));
  };

  // Filter products based on search
  const filteredProducts = searchFilter
    ? ALL_PRODUCTS.filter(
        (p) =>
          p.name.toLowerCase().includes(searchFilter) ||
          p.desc.toLowerCase().includes(searchFilter)
      )
    : null;

  const ProductCard = ({ product }) => (
    <Card sx={{
      mx: "auto",
      width: "100%",
      display: "flex",
      flexDirection: "column",
      height: "100%",
    }} className="box">

      {/* Fixed-height image area */}
      <Box sx={{
        height: { xs: 100, sm: 130, md: 140 },
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f8fffe",
        borderBottom: "1px solid #f0f0f0",
        overflow: "hidden",
        p: { xs: 0.5, sm: 1 },
      }}>
        <img
          src={product.image}
          alt={product.name}
          style={{ maxHeight: "100%", maxWidth: "100%", objectFit: "contain" }}
        />
      </Box>

      {/* Content */}
      <CardContent sx={{
        pb: 0,
        flexGrow: 1,
        display: "flex",
        flexDirection: "column",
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
          🛒 Buy Now
        </Button>
      </CardActions>
    </Card>
  );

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
              <div><img src="/2 (1).png" alt="banner1" className="banner-img" /></div>
              <div><img src="/2 (2).png" alt="banner2" className="banner-img" /></div>
              <div><img src="/2 (3).png" alt="banner3" className="banner-img" /></div>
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
              <img src="/1.jpg" alt="MediStore" />
            </div>

            {/* Product Categories */}
            {CATEGORIES.map((cat) => (
              <div className="services" key={cat.label}>
                <h2>{cat.label}:</h2>
                <div className="services-boxs">
                  {cat.ids.map((id) => {
                    const p = PRODUCT_MAP[id];
                    return p ? <ProductCard key={id} product={p} /> : null;
                  })}
                </div>
              </div>
            ))}
          </>
        )}
      </Box>

      <Footer />
    </>
  );
}
