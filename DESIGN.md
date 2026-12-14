# MediStore MERN — Design System Specification (`DESIGN.md`)

## 1. Visual Direction & Design Principles

- **Healthcare Trust & Clarity**: Clean white surfaces framed by calming mint backgrounds and medical-teal calls to action.
- **Mobile-First Scannability**: Compact product cards (2-column grid on mobile, 1-column under `380px`), collapsible navigation drawer, and horizontally scrollable admin tables.
- **Consistent Feedback**: Standardized SweetAlert2 modals for confirmations, warnings, and validation alongside MUI form helper texts.

---

## 2. Color System

| Role | Value | Usage |
| :--- | :--- | :--- |
| Page Canvas | `rgb(218, 250, 239)` | Storefront, Auth, Cart, Orders, Profile, Payment, 404 backgrounds |
| Brand Navbar / Hero | `aquamarine` (`#7fffd4`) | Top sticky `AppBar` and homepage hero banner section |
| Section Accent (About) | `rgb(175, 249, 175)` | *Why Choose MediStore* cards and *What Our Customer Say* section |
| Primary Brand / CTA | `#00897b` (hover `#00695c`) | Primary buttons, avatars, progress indicators, active category chips |
| Deep Teal (Admin) | `#004d40` | Admin sidebar background, table header backgrounds, Admin Login backdrop |
| Admin Accent | `#80cbc4` | Active sidebar icons and secondary header metadata |
| High-Contrast Emphasis | `#8e1b0f` | Bold accent copy (`MediStore`) over `#7fffd4` (`>= 4.5:1` contrast) |
| Card / Input Surface | `#ffffff` / `#f8fffe` | Content cards, modals, search bar, product image containers |
| Destructive / Error | `#e53935` / `#d32f2f` / `#c62828` | Delete actions, error states, out-of-stock/failed chips |

---

## 3. Typography

- **Primary Font Stack**: System UI sans-serif (`-apple-system`, `BlinkMacSystemFont`, `'Segoe UI'`, `'Roboto'`, sans-serif) with Roboto metrics via Material UI defaults.
- **Scale & Hierarchy**:
  - Hero Headline (`h1`): `46px` desktop, `32px` tablet (`<= 960px`), `22px` mobile (`<= 600px`), `20px` small mobile (`<= 380px`).
  - Section Titles (`h2` / `h4`): `26px` desktop / `17px` mobile (`fontWeight: 800`, `#00695c`).
  - Card Titles: `14px` desktop, `13px` tablet, `11–12px` mobile (`fontWeight: 700`).
  - Body / Helper Copy: `12–16px`, `line-height: 1.5–1.6`.
  - Monospace (`<code>`): Transaction IDs and Order IDs.

---

## 4. Spacing & Layout System

- **Grid & Containers**:
  - Product Grid (`.services-boxs`): CSS Grid `repeat(auto-fill, minmax(210px, 1fr))`, `20px` gap desktop; `minmax(180px, 1fr)` / `16px` tablet; `repeat(2, 1fr)` / `8px` mobile; `1fr` at `<= 380px`.
  - Admin Dashboard: Fixed `240px` left sidebar (`md+`), temporary drawer on mobile (`xs`/`sm`), sticky top app bar, responsive KPI card grids (`1fr 1fr` mobile, `repeat(3–6, 1fr)` desktop).
- **Border Radii**: `12px` product/banner cards, `18px` SweetAlert2 popups, `8–12px` inputs and buttons.
- **Elevation**: Subtle card shadows (`0 2px 8px rgba(0,0,0,0.1)` resting, `0 8px 24px rgba(0,0,0,0.18)` hover).

---

## 5. Reusable Components & Shared Patterns

- **`HomeNavbar`**: Sticky top bar with mobile drawer trigger, `MediStore` logo (`80×28` scaled), desktop navigation links, live medicine search bar + dropdown preview, Cart badge icon, separate `📦 My Orders` button, and authenticated user menu (`Avatar` with `profilePhoto` or initial + Edit Profile / Switch Account / Log Out) or Login CTA.
- **`PasswordField`**: Standardized MUI `TextField` wrapper adding an end-adornment `Visibility` / `VisibilityOff` toggle button (`aria-label` accessible, focus-safe `onMouseDown` handling).
- **`swal.jsx` Popups**: Branded modals (`ms-popup`, `ms-btn-confirm`, `ms-btn-cancel`, `ms-btn-danger`) covering `swSuccess`, `swError`, `swWarning`, `swCartAdded`, `swOrderSuccess`, `swLoginRequired`, `swDeleteConfirm`, `swValidation`, and `swLogout` with HTML escaping on dynamic strings.
- **Product Card & Detail Modal**: Equal-height card (`height: 100%`, bottom-aligned CTA), optional *Out of Stock* badge, clickable preview opening a modal with quantity stepper (`1–20`).

---

## 6. Navigation, Forms & Interaction States

- **Forms**: All email fields use `type="email"` with on-blur inline `error` + `helperText` and submit-time validation; password fields use `PasswordField`; file uploads compress images client-side via Canvas (`utils/image.js`) with immediate preview.
- **Loading / Empty / Error States**:
  - Route transitions display a centered teal `CircularProgress`.
  - Empty collections render clear explanatory copy and primary recovery actions (e.g., *Browse Medicines*, *Shop Now*).
  - Network/cold-start errors distinguish connection timeouts from backend `400`/`401` validation messages.
- **Carousels (`react-slick`)**:
  - Homepage Banner: Uniform outer padding (`12px` / `10px` / `8px`), locked `1249:302` aspect ratio (zero text cropping), dots inside bottom edge, arrows hidden at `<= 600px`.
  - Customer Reviews (`About`): 3 slides desktop, 2 slides tablet, 1 slide mobile, equal-height flex cards.

---

## 7. Accessibility & Responsive Rules

- All icon-only controls (`MenuIcon`, `SearchIcon`, `ShoppingCartIcon` link, password visibility toggle) must carry descriptive `aria-label` attributes.
- All foreground/background pairs must meet WCAG AA (`>= 4.5:1` for normal/bold small text).
- All non-decorative images specify explicit `width`/`height` attributes matching natural aspect ratios to eliminate Cumulative Layout Shift (`CLS = 0`).
- Admin sidebar uses a full-height flex-column layout with scrollable nav list and fixed-bottom `flexShrink: 0` Logout section so items never overlap on shorter viewports.
