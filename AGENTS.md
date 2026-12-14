# MediStore MERN — Engineering & Agent Rules (`AGENTS.md`)

All contributors and coding agents working in this repository must follow these rules before proposing or writing changes.

## 1. Source Inspection & Scope Discipline
- Read the relevant existing routes, models, utilities, and React components before editing; never assume field names, response shapes, or routes.
- Keep changes focused strictly on the requested task. Avoid unrelated refactors, stylistic rewrites, or adding npm dependencies when standard Node/browser/MUI capabilities already suffice.
- Reference and stay aligned with `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `DATABASE.md`, and `API.md`.

## 2. Project Structure & Reuse
- **Backend (`backend/`)**: Keep Express route registration in `server.js`, domain routers in `routes/`, Mongoose schemas in `models/`, auth/security middleware in `middleware/`, and shared helpers in `utils/`.
- **Frontend (`frontend/src/`)**: Keep all API base configuration in `utils/api.jsx` (`API_BASE`, `ADMIN_BASE_PATH`), auth/cart context exclusively in `context/AuthContext.jsx`, notifications in `utils/swal.jsx`, input rules in `utils/validation.js`, image resizing in `utils/image.js`, and shared password inputs in `components/PasswordField.jsx`.
- Do not duplicate logic across pages/routes; extract or extend existing shared modules instead.

## 3. Security & Secrets Rules
- **Never commit secrets**: Never place live database URIs, JWT secrets, admin passwords, or tokens in tracked files, `.env.example`, or docs; never read `.env` contents into logs or responses.
- **No fake client authentication**: Never issue mock JWTs, offline password checks, or bypass backend JWT verification.
- **Server-side authority**: Always enforce authentication (`protect`), role checks (`adminOnly`), resource ownership (`user: req.user.id`), item price/stock resolution (`resolveVerifiedOrderItems`), and state transitions on the backend.
- **Safe HTML & Uploads**: Never pass unescaped user/admin strings into `dangerouslySetInnerHTML`, `innerHTML`, or SweetAlert2 `html` templates (use React JSX or `escapeHtml`). Disallow SVG data URIs (`image/svg+xml`) in user/product image inputs.
- **CORS & Headers**: Keep explicit origin allowlists in `backend/server.js` (never `*` with credentials) and maintain security headers and rate limits on auth and public submission routes.

## 4. Database & API Access Conventions
- Always strip `password` (`serializeUser` or `.select("-password")`) when returning or populating user records.
- Use explicit string/number/boolean coercion and allowlist validation before database writes and `findByIdAndUpdate` calls (`runValidators: true`).
- Do not expose raw internal error stacks or database error strings in `500` API responses; log diagnostic metadata without PII/secrets server-side instead.

## 5. UI, Design & Performance Standards
- Maintain existing MediStore teal/mint design tokens (`#00897b`, `#00695c`, `#004d40`, `rgb(218, 250, 239)`) and accessible contrast ratios (`>= 4.5:1`).
- Keep explicit `width`/`height` dimensions on images and `aria-label` attributes on icon-only buttons/links.
- Preserve lazy-loaded routes in `frontend/src/App.jsx` and chunk splitting in `frontend/vite.config.js`.

## 6. Testing, Verification & Git Discipline
- Run backend unit tests (`npm --prefix backend test`) and frontend production build (`npm --prefix frontend run build`) after any change before reporting completion.
- Report only observed test results, exact file paths, and real command outputs.
- Never run `git push`, alter production database records, or delete `.env` files unless explicitly requested by the user.
