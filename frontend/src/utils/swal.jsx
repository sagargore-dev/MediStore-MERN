import Swal from "sweetalert2";

// Inject MediStore branded styles once
const injectStyles = () => {
  if (document.getElementById("ms-swal-styles")) return;
  const style = document.createElement("style");
  style.id = "ms-swal-styles";
  style.textContent = `
    .ms-popup   { border-radius: 18px !important; font-family: 'Segoe UI', sans-serif !important; padding: 28px 20px !important; }
    .ms-title   { font-size: 20px !important; font-weight: 800 !important; color: #1a1a1a !important; }
    .ms-btn-confirm {
      background: #00897b !important; color: #fff !important;
      border: none !important; border-radius: 10px !important;
      padding: 10px 28px !important; font-size: 15px !important;
      font-weight: 700 !important; cursor: pointer !important;
      transition: background .2s !important;
    }
    .ms-btn-confirm:hover { background: #00695c !important; }
    .ms-btn-cancel {
      background: #f5f5f5 !important; color: #555 !important;
      border: none !important; border-radius: 10px !important;
      padding: 10px 24px !important; font-size: 15px !important;
      font-weight: 600 !important; cursor: pointer !important;
      margin-right: 8px !important;
    }
    .ms-btn-cancel:hover { background: #e0e0e0 !important; }
    .ms-btn-danger {
      background: #e53935 !important; color: #fff !important;
      border: none !important; border-radius: 10px !important;
      padding: 10px 28px !important; font-size: 15px !important;
      font-weight: 700 !important; cursor: pointer !important;
    }
    .ms-btn-danger:hover { background: #b71c1c !important; }
  `;
  document.head.appendChild(style);
};

const base = () => {
  injectStyles();
  return {
    customClass: {
      popup:         "ms-popup",
      confirmButton: "ms-btn-confirm",
      cancelButton:  "ms-btn-cancel",
      title:         "ms-title",
    },
    buttonsStyling: false,
  };
};

export const swSuccess = (title, text = "", timer = 2200) =>
  Swal.fire({
    ...base(),
    icon: "success",
    title,
    text,
    timer,
    timerProgressBar: true,
    showConfirmButton: timer ? false : true,
    confirmButtonText: "OK",
  });

export const swError = (title, text = "") =>
  Swal.fire({
    ...base(),
    icon: "error",
    title,
    text,
    confirmButtonText: "Try Again",
    customClass: { ...base().customClass, confirmButton: "ms-btn-danger" },
  });

export const swWarning = (title, text = "", confirmText = "Yes", cancelText = "Cancel") =>
  Swal.fire({
    ...base(),
    icon: "warning",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    customClass: { ...base().customClass, confirmButton: "ms-btn-danger" },
    reverseButtons: true,
  });

export const swInfo = (title, text = "", confirmText = "OK") =>
  Swal.fire({
    ...base(),
    icon: "info",
    title,
    text,
    confirmButtonText: confirmText,
  });

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#39;";
      default: return ch;
    }
  });
}

export const swCartAdded = (productName, onViewCart) =>
  Swal.fire({
    ...base(),
    icon: "success",
    title: "Added to Cart! 🛒",
    html: `<b>${escapeHtml(productName)}</b> has been added to your cart.`,
    showCancelButton: true,
    confirmButtonText: "View Cart",
    cancelButtonText: "Continue Shopping",
    reverseButtons: true,
  }).then((r) => { if (r.isConfirmed && onViewCart) onViewCart(); });

export const swOrderSuccess = (orderId, onTrack) =>
  Swal.fire({
    ...base(),
    icon: "success",
    title: "Order Placed! 🎉",
    html: `
      <div style="text-align:center">
        <p style="margin:8px 0;color:#555">Your order has been placed successfully.</p>
        <div style="background:#f0fdf4;border-radius:10px;padding:10px 16px;margin:12px 0;display:inline-block">
          <span style="font-size:12px;color:#888">Order ID</span><br/>
          <code style="font-size:15px;font-weight:700;color:#00695c">${escapeHtml(orderId)}</code>
        </div>
        <p style="font-size:13px;color:#888">Track your order status in My Orders</p>
      </div>
    `,
    confirmButtonText: "Track My Order",
    showCancelButton: true,
    cancelButtonText: "Go Home",
    reverseButtons: true,
  }).then((r) => { if (r.isConfirmed && onTrack) onTrack(); });

export const swLogout = () =>
  Swal.fire({
    ...base(),
    icon: "success",
    title: "Logged Out",
    text: "You have been signed out successfully.",
    timer: 1600,
    timerProgressBar: true,
    showConfirmButton: false,
  });

export const swLoginRequired = (onLogin) =>
  Swal.fire({
    ...base(),
    icon: "info",
    title: "Login Required",
    text: "Please login to continue.",
    confirmButtonText: "Login Now",
    showCancelButton: true,
    cancelButtonText: "Maybe Later",
    reverseButtons: true,
  }).then((r) => { if (r.isConfirmed && onLogin) onLogin(); });

export const swDeleteConfirm = (itemName = "this item") =>
  Swal.fire({
    ...base(),
    icon: "warning",
    title: "Delete?",
    text: `Are you sure you want to delete ${itemName}? This cannot be undone.`,
    showCancelButton: true,
    confirmButtonText: "Yes, Delete",
    cancelButtonText: "Cancel",
    customClass: { ...base().customClass, confirmButton: "ms-btn-danger" },
    reverseButtons: true,
  });

export const swValidation = (message) =>
  Swal.fire({
    ...base(),
    icon: "warning",
    title: "Please Check",
    text: message,
    confirmButtonText: "Got It",
  });

export default Swal;
