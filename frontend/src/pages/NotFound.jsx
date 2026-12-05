import React from "react";
import { Box, Typography, Button } from "@mui/material";
import { useNavigate } from "react-router-dom";
import HomeNavbar from "../components/HomeNavbar";
import Footer from "../components/Footer";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <>
      <HomeNavbar />
      <Box
        sx={{
          minHeight: "75vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "rgb(218, 250, 239)",
          textAlign: "center",
          p: 3,
          gap: 1.5,
        }}
      >
        <Typography variant="h2" fontWeight={800} sx={{ color: "#00695c" }}>
          404
        </Typography>
        <Typography variant="h5" fontWeight={700} color="text.primary">
          Page Not Found
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420, mb: 1 }}>
          The page you are looking for does not exist or may have been moved.
        </Typography>
        <Button
          variant="contained"
          onClick={() => navigate("/")}
          sx={{ bgcolor: "#00897b", fontWeight: 700, px: 4, borderRadius: 2, "&:hover": { bgcolor: "#00695c" } }}
        >
          Go Back Home
        </Button>
      </Box>
      <Footer />
    </>
  );
}
