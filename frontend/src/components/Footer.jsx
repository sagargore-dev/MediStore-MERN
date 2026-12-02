import React from "react";
import { Box, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import "./Footer.css";

const Footer = () => {
  const quickLinks = [
    { label: "Home",     path: "/" },
    { label: "About",    path: "/about" },
    { label: "Services", path: "/services" },
    { label: "Contact",  path: "/contact" },
  ];

  return (
    <Box className="footer">
      <div className="footer-container">

        {/* Brand */}
        <div className="footer-section">
          <h2>MediStore</h2>
          <p>
            MediStore is your trusted online pharmacy to order medicines,
            healthcare products and wellness essentials safely.
          </p>
        </div>

        {/* Quick Links */}
        <div className="footer-section">
          <h3>Quick Links</h3>
          <ul>
            {quickLinks.map((item) => (
              <li key={item.label}>
                <Link to={item.path} className="footer-link">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div className="footer-section">
          <h3>Contact</h3>
          <p>📧 sagargore7200@gmail.com</p>
          <p>📞 +91 8380902376</p>
          <p>📍 Ahilyanagar, India</p>
        </div>

      </div>

      <Typography className="footer-bottom">
        © 2026 MediStore. All Rights Reserved.
      </Typography>
    </Box>
  );
};

export default Footer;
