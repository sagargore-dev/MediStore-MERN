import React, { useState, useEffect } from "react";
import {
  Box, Card, CardContent, TextField, Button, Typography, Avatar, Rating
} from "@mui/material";
import axios from "axios";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext.jsx";
import { Link } from "react-router-dom";
import { API_BASE } from "../utils/api.jsx";
import { swSuccess, swError, swValidation } from "../utils/swal.jsx";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "./About.css";

const DUMMY_REVIEWS = [
  {
    _id: "dummy-1",
    name: "Rohit Patil",
    image: "/R1.jpg",
    rating: 5,
    comment: "Excellent service and genuine medicines. I always buy from MediStore!",
    isDummy: true,
  },
  {
    _id: "dummy-2",
    name: "Pooja Deshmukh",
    image: "/R2.jpg",
    rating: 5,
    comment: "The home delivery is so quick and convenient. Highly recommended!",
    isDummy: true,
  },
  {
    _id: "dummy-3",
    name: "Ajay Kale",
    image: "/R3.jpg",
    rating: 5,
    comment: "Affordable prices and great customer service. Trusted for years.",
    isDummy: true,
  },
];

const About = () => {
  const { user, token } = useAuth();
  const [liveReviews, setLiveReviews] = useState([]);
  const [name, setName] = useState(user?.name || "");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setName(user?.name || "");
  }, [user?.name]);

  useEffect(() => {
    axios
      .get(`${API_BASE}/api/reviews`)
      .then((res) => {
        if (Array.isArray(res.data)) {
          setLiveReviews(res.data);
        }
      })
      .catch(() => {
        // Fallback to dummy comments when backend is unreachable
      });
  }, []);

  const displayedReviews =
    liveReviews.length > 0
      ? liveReviews.length < 3
        ? [...liveReviews, ...DUMMY_REVIEWS.slice(0, 3 - liveReviews.length)]
        : liveReviews
      : DUMMY_REVIEWS;

  const reviewSliderSettings = {
    dots: true,
    infinite: displayedReviews.length > 3,
    speed: 500,
    autoplay: displayedReviews.length > 1,
    autoplaySpeed: 3500,
    pauseOnHover: true,
    slidesToShow: Math.min(3, displayedReviews.length),
    slidesToScroll: 1,
    responsive: [
      {
        breakpoint: 960,
        settings: {
          slidesToShow: Math.min(2, displayedReviews.length),
          infinite: displayedReviews.length > 2,
        },
      },
      {
        breakpoint: 600,
        settings: {
          slidesToShow: 1,
          infinite: displayedReviews.length > 1,
          arrows: false,
        },
      },
    ],
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!name.trim() || !comment.trim()) {
      swValidation("Please enter your name and comment.");
      return;
    }

    setSubmitting(true);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.post(
        `${API_BASE}/api/reviews`,
        { name: name.trim(), comment: comment.trim(), rating },
        { headers }
      );
      setLiveReviews((prev) => [res.data.review, ...prev]);
      setComment("");
      setRating(5);
      swSuccess("Comment Added! 💬", "Your review is now live in What Our Customer Say.");
    } catch (err) {
      swError("Failed to Post", err.response?.data?.message || "Could not save your comment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <HomeNavbar />

      <div className="header1">
        <h1>About Us:</h1>
        <p>Learn more about MediStore and our commitment to your health.</p>
      </div>

      <div className="head">
        <img src="./1.jpg" alt="MediStore" />
        <div className="head-text">
          <h1>Our Story:</h1>
          <p>
            <strong>MediStore</strong> has been providing trusted healthcare products and services since 2010. We
            are committed to offering genuine medicines, healthcare items, and personalized support to our
            customers.<br /><br />
            Our mission is to make quality healthcare accessible, affordable, and reliable for every individual and
            family in our community.
          </p>
          <div className="stats">
            <div>
              <h2>15+</h2>
              <p>Years Experience</p>
            </div>
            <div>
              <h2>10K+</h2>
              <p>Happy Customers</p>
            </div>
            <div>
              <h2>100%</h2>
              <p>Trusted Quality</p>
            </div>
          </div>
        </div>
      </div>

      <div className="Choose">
        <h2>Why Choose MediStore</h2>
        <div className="Choose-box">
          <div className="Choose-item">
            <i className="fa-solid fa-truck-medical"></i>
            <h3>Fast Delivery</h3>
            <p>Get your medicines delivered quickly and safely to your home.</p>
          </div>
          <div className="Choose-item">
            <i className="fa-solid fa-shield-halved"></i>
            <h3>Secure Payments</h3>
            <p>We ensure your payment and personal data are fully protected.</p>
          </div>
          <div className="Choose-item">
            <i className="fa-solid fa-headset"></i>
            <h3>24/7 Support</h3>
            <p>Our support team is available anytime to assist you.</p>
          </div>
        </div>
      </div>

      <div className="review">
        <h1>What Our Customer Say</h1>

        <div className="review-slider-wrap">
          <Slider {...reviewSliderSettings} className="review-slider">
            {displayedReviews.map((rev) => (
              <div className="review-slide" key={rev._id}>
                <div className="review-box">
                  {rev.image ? (
                    <img src={rev.image} alt={rev.name} />
                  ) : (
                    <Avatar sx={{ bgcolor: "#00897b", width: 50, height: 50, mx: "auto", mb: 1, fontWeight: 700 }}>
                      {rev.name?.[0]?.toUpperCase() || "C"}
                    </Avatar>
                  )}
                  <h3 style={{ marginTop: 8, marginBottom: 4 }}>{rev.name}</h3>
                  <Rating value={rev.rating || 5} readOnly size="small" sx={{ mb: 1 }} />
                  <p>"{rev.comment}"</p>
                  {!rev.isDummy && rev.createdAt && (
                    <Typography variant="caption" sx={{ color: "#777", display: "block", mt: 1 }}>
                      {new Date(rev.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </Typography>
                  )}
                </div>
              </div>
            ))}
          </Slider>
        </div>

        {/* Live Comment Submission Box */}
        <Box sx={{ width: "100%", display: "flex", justifyContent: "center", mt: 2, px: 1 }}>
          <Card sx={{ width: "100%", maxWidth: 520, borderRadius: 3, boxShadow: "0 4px 16px rgba(0,0,0,0.1)" }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 800, color: "#00695c", mb: 1.5 }}>
                💬 Share Your Experience
              </Typography>
              <Box component="form" onSubmit={handleSubmitReview} sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                <TextField
                  label="Your Name"
                  size="small"
                  fullWidth
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  helperText={
                    user?.name ? (
                      <>
                        Using your profile name •{" "}
                        <Link to="/profile" style={{ color: "#00897b", fontWeight: 600, textDecoration: "none" }}>
                          Edit Profile
                        </Link>
                      </>
                    ) : (
                      "Enter your name"
                    )
                  }
                />
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Typography sx={{ fontSize: 13, color: "#555" }}>Rating:</Typography>
                  <Rating
                    value={rating}
                    onChange={(_, newValue) => setRating(newValue || 5)}
                    size="small"
                  />
                </Box>
                <TextField
                  label="Write your comment..."
                  size="small"
                  fullWidth
                  multiline
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <Button
                  type="submit"
                  variant="contained"
                  disabled={submitting}
                  sx={{ bgcolor: "#00897b", fontWeight: 700, "&:hover": { bgcolor: "#00695c" } }}
                >
                  {submitting ? "Posting..." : "Post Comment"}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Box>
      </div>

      <Footer />
    </>
  );
};

export default About;
