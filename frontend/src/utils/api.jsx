// Central API base URL
// Local development: http://localhost:5000
// Production: Render backend URL from Vercel environment variables
const DEFAULT_API_URL = import.meta.env.PROD
  ? "https://medistore-mern.onrender.com"
  : "http://localhost:5000";

const RAW_API_URL = import.meta.env.VITE_API_URL || DEFAULT_API_URL;
const SAFE_API_URL =
  import.meta.env.PROD && !RAW_API_URL.startsWith("https://")
    ? DEFAULT_API_URL
    : RAW_API_URL;

export const API_BASE = SAFE_API_URL.replace(/\/$/, "");

// Custom hidden admin route prefix
export const ADMIN_BASE_PATH =
  import.meta.env.VITE_ADMIN_PATH || "/ms-portal-x9k2";
