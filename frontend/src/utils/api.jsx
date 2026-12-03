// Central API base URL
// With Vite proxy, /api calls are forwarded to http://localhost:5000
// So we use relative URLs in development
export const API_BASE = "http://localhost:5000";

// Custom hidden admin route prefix (does not use /admin)
export const ADMIN_BASE_PATH = import.meta.env.VITE_ADMIN_PATH || "/ms-portal-x9k2";
