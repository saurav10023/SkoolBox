# SkoolBox Frontend Architecture & React Native Migration Guide

This document describes **every file in `Frontend/`**, its folder structure, responsibilities, API calls, and what needs to change when porting the storefront (and optional admin panel) to **React Native**.

---

## 1. Directory Tree (`Frontend/`)

```text
Frontend/
├── .env                           # Client env vars (VITE_API_URL, VITE_FIREBASE_*)
├── .gitignore                     # Ignores node_modules, dist, .env
├── _redirects                     # Duplicate root SPA rewrite file
├── index.html
├── package.json
├── package-lock.json              # Locked npm dependency tree
├── vite.config.js
├── eslint.config.js
├── vercel.json
├── README.md
├── public/
│   └── _redirects
└── src/
    ├── main.jsx                       # Active router & app entry point
    ├── Layout.jsx                     # Shared Navbar + Outlet + Footer shell
    ├── ScrollToTop.jsx                # Scrolls window to top on route change
    ├── firebase.js                    # Firebase Auth Web SDK initialization
    ├── index.css                      # Tailwind CSS v4 entry
    ├── App.css                        # Legacy stylesheet (unused)
    ├── App.jsx                        # Legacy starter router (unused by main.jsx)
    │
    ├── api/
    │   └── axios.js                   # Axios client + Bearer token & 401 refresh logic
    │
    ├── context/
    │   ├── AuthContext.jsx            # Global user session state (login/logout/refresh)
    │   └── CartContext.jsx            # Global shopping cart state & CRUD helpers
    │
    ├── components/
    │   ├── Navbar.jsx                 # Header navigation, live search, cart badge, user menu
    │   ├── Footer.jsx                 # Store info, category links, hours, WhatsApp link
    │   └── ProductCard.jsx            # Legacy starter card component (unused)
    │
    ├── utils/
    │   └── generateInvoice.js         # Client-side PDF invoice generator (jsPDF + Canvas)
    │
    ├── assets/
    │   ├── logo.webp                  # Store logo (33 KB WebP)
    │   └── react.svg                  # Starter SVG (unused in active UI)
    │
    ├── images/
    │   └── hero.webp                  # Home hero banner image (116 KB WebP)
    │
    ├── Home/
    │   ├── Home.jsx                   # Home page composing Hero + category sections
    │   ├── Hero.jsx                   # Hero banner, quick category links, CTA
    │   ├── Uniform.jsx                # Uniform catalog grid + "Set" filter toggle
    │   ├── Socks.jsx                  # Socks catalog grid
    │   ├── Bag.jsx                    # School bags catalog grid
    │   ├── ProductView.jsx            # Product detail screen, size selector, add-to-cart
    │   ├── BagDetails.jsx             # Legacy hardcoded detail page (unused)
    │   ├── UniformDetails.jsx         # Legacy hardcoded detail page (unused)
    │   └── UniformSummerBoys.jsx      # Legacy hardcoded uniform list (unused)
    │
    ├── pages/
    │   ├── Products.jsx               # Full filterable/searchable catalog page
    │   ├── Cart.jsx                   # Shopping cart page (qty +/- , remove, clear, subtotal)
    │   ├── Checkout.jsx               # Delivery address, COD / Razorpay online checkout
    │   ├── OrderDetails.jsx           # Single order tracking, retry Razorpay, cancel, PDF invoice
    │   ├── Profile.jsx                # User profile edit, avatar upload, saved addresses, my orders
    │   ├── Login.jsx                  # Mobile/username + password login
    │   ├── Register.jsx               # Firebase phone OTP verification + account registration
    │   ├── ForgetPassword.jsx         # Firebase phone OTP password reset flow
    │   └── Admin.jsx                  # Admin shell: live KPI summary cards + 5 management tabs
    │
    └── Admin/
        ├── constants.js               # Admin tab definitions + order/payment badge colors
        ├── Overview.jsx               # Analytics dashboard (Recharts KPIs, revenue, stock risk)
        ├── Orders.jsx                 # Active/Completed orders, search, status/refund/cancel/delete
        ├── CreateOrder.jsx            # Manual/offline order builder for walk-in/phone customers
        ├── Products.jsx               # Admin catalog grid, low-stock alerts, availability toggles
        ├── ProductModal.jsx           # Create / edit product (sizes, prices, stock, image add/keep)
        ├── StockModal.jsx             # Quick per-size stock adjustment modal
        ├── UsersTab.jsx               # Customer & admin list, search, block, role toggle, password reset
        ├── UserOrdersModal.jsx        # Paginated modal showing all orders for a specific user
        ├── ConfirmModal .jsx          # Confirmation dialog portal (note trailing space before .jsx)
        └── Toast.jsx                  # Floating success/error toast alert
```

---

## 2. File-by-File Explanation

### A. Frontend Root & Build Files (Web-Specific)
> In React Native (Expo or Bare RN), these Vite/hosting files are **replaced** by `app.json` / `metro.config.js` / `babel.config.js`.

| File | Purpose |
|---|---|
| `Frontend/index.html` | HTML shell mounting `#root` and loading `/src/main.jsx`. |
| `Frontend/package.json` & `package-lock.json` | Web dependencies (`react`, `react-router-dom`, `axios`, `firebase`, `lucide-react`, `recharts`, `jspdf`, `tailwindcss`, and unused `@emailjs/browser`) and locked dependency graph. |
| `Frontend/vite.config.js` | Vite + React + Tailwind plugin config with manual chunk splitting (`vendor-react`, `vendor-charts`, `vendor-pdf`, `vendor-firebase`). |
| `Frontend/eslint.config.js` | ESLint 9 flat config for React hooks and Vite refresh rules. |
| `Frontend/vercel.json`, `_redirects`, & `public/_redirects` | SPA fallback rewrites routing all paths to `index.html` for Vercel/Netlify hosting (`_redirects` exists both in root and `public/`). |
| `Frontend/.env` & `.gitignore` | Stores client env var values (excluded from Git via `.gitignore`). |
| `Frontend/README.md` | Default Vite React template README. |

---

### B. Entry Point, Routing Shell & Firebase Setup

| File | What It Does | React Native Equivalent |
|---|---|---|
| `src/main.jsx` | Mounts React app wrapped in `<AuthProvider>` -> `<CartProvider>` -> `<RouterProvider>`. Defines all 11 active routes (`/`, `/login`, `/register`, `/profile`, `/cart`, `/admin`, `/products/:id`, `/forgotpassword`, `/checkout`, `/orders/:id`, `/products`) with `React.lazy` code splitting for non-home routes. | `App.tsx` wrapping `<AuthProvider>` -> `<CartProvider>` -> `<NavigationContainer>` (React Navigation) or Expo Router `_layout.tsx`. |
| `src/Layout.jsx` | Shared page shell rendering `<ScrollToTop />`, `<Navbar />`, `<Outlet />`, and `<Footer />`. | React Navigation Stack header / Bottom Tab Navigator. |
| `src/ScrollToTop.jsx` | Listens to `useLocation().pathname` and runs `window.scrollTo({ top: 0, behavior: "smooth" })`. | Handled natively by React Navigation screen transitions (or `FlatList`/`ScrollView` refs). |
| `src/firebase.js` | Initializes Firebase Web App (`initializeApp`) and exports `auth = getAuth(app)` using `VITE_FIREBASE_*` env vars. | Replace with `@react-native-firebase/auth` (native Google/Apple config files) or Firebase JS SDK with RN persistence. |
| `src/index.css` / `src/App.css` | Tailwind CSS v4 import (`index.css`) and empty legacy `App.css`. | NativeWind (`global.css`) or React Native `StyleSheet`. |

---

### C. API Client & State Contexts (Highly Reusable in React Native!)

These three files hold your core business state and can be reused in React Native with small storage/navigation adjustments:

1. **`src/api/axios.js`** (`exports: default API`)
   - Creates an Axios instance pointing to `VITE_API_URL` (`withCredentials: true`).
   - **Request interceptor**: Reads `accessToken` from `localStorage` and attaches `Authorization: Bearer <token>`.
   - **Response interceptor**: On HTTP `401` (once via `_retry`), calls `POST /api/v1/users/refresh-token`, saves any returned `accessToken`, and replays the failed request. If refresh fails, clears `user` & `accessToken` and redirects to `/login` unless `_skipAuthRedirect` is set.
   - **RN Change Needed**: Replace `localStorage` with `expo-secure-store` (or `@react-native-async-storage/async-storage`), pass `process.env.EXPO_PUBLIC_API_URL`, remove `window.location.href` (trigger logout callback / navigation reset instead), and send `refreshToken` in body/secure header if RN cookie handling varies across platforms.

2. **`src/context/AuthContext.jsx`** (`exports: AuthContext, AuthProvider, useAuth`)
   - Stores `{ user, loading }` state and restores cached `user` on mount, then verifies session via `GET /api/v1/users/current-user` (`_skipAuthRedirect: true`).
   - Exposes `login(data)` (stores `user` + `accessToken`), `logout()` (`POST /api/v1/users/logout` + clears local state), `refreshUser()`, and `setUser`.
   - **RN Change Needed**: Replace `localStorage` reads/writes with async storage / SecureStore hydration on startup.

3. **`src/context/CartContext.jsx`** (`exports: CartContext, CartProvider, useCart`)
   - Watches `user` from `useAuth()`: automatically fetches cart when logged in (`GET /api/v1/cart`) and resets cart on logout.
   - Exposes `{ cart, total, cartCount, loading, error, fetchCart, addToCart, updateItem, removeItem, clearCart }`:
     - `addToCart(productId, size, quantity)` -> `POST /api/v1/cart`
     - `updateItem(productId, size, quantity)` -> `PATCH /api/v1/cart`
     - `removeItem(productId, size)` -> `DELETE /api/v1/cart/item`
     - `clearCart()` -> `DELETE /api/v1/cart`
   - **RN Change Needed**: **Zero logic changes** (uses `API` directly; works out of the box once `axios.js` is adapted!).

---

### D. Shared Components & Utilities

| File | What It Does | React Native Notes |
|---|---|---|
| `src/components/Navbar.jsx` | Sticky/floating glassmorphic header with category links (`Uniforms`, `Bags`, `Socks`), debounced live search (`GET /api/v1/products/filter?name=...&limit=6`), cart item count badge (`cartCount`), profile/admin links, and mobile drawer. | Replace with React Navigation top bar + Bottom Tabs (`Home`, `Search/Catalog`, `Cart`, `Profile`), plus a search modal/screen using the same `/api/v1/products/filter` endpoint. |
| `src/components/Footer.jsx` | Store details (Gumla, Jharkhand), live open/closed store hours indicator, quick links, contact info, and WhatsApp chat link (`https://wa.me/...`). | Optional in mobile apps; move support contact & WhatsApp `Linking.openURL(...)` into `Profile` / `Help` screen. |
| `src/utils/generateInvoice.js` (`export const generateInvoice`) | Builds a styled PDF invoice for an order using `jsPDF`, drawing `logo.webp` onto an HTML `<canvas>` to convert to PNG data URL, then triggers browser PDF download. | Replace `jsPDF` + `document.createElement("canvas")` with HTML template + `expo-print` (`Print.printToFileAsync`) + `expo-sharing` (or `react-native-html-to-pdf`). |

---

### E. Home & Product Discovery (`src/Home/`)

| File | What It Does | APIs Called | React Native Notes |
|---|---|---|---|
| `src/Home/Home.jsx` | Composes the landing storefront vertically: `<Hero />`, `<Uniform />`, `<Socks />`, `<Bag />`. | None directly | Convert to a `HomeScreen` using `ScrollView` / `SectionList` / `FlatList`. |
| `src/Home/Hero.jsx` | Renders hero banner (`hero.webp`), quick category jump chips (`Uniforms`, `Bags`, `Stationery`, `Socks`), and "Shop Catalog" CTA. Uses `IntersectionObserver` scroll reveal. | None | Static RN hero card + category pills navigating to `ProductsScreen` with `{ category }`. Remove `IntersectionObserver` / CSS blur animations. |
| `src/Home/Uniform.jsx` | Fetches uniform products, filters `All` vs `Set` (matching `/set/i` in product name), shows skeleton loaders, price range (`₹min–max`), out-of-stock state, and card tap -> `/products/:id`. | `GET /api/v1/products?category=uniform` | Horizontal/2-column `FlatList` + RN `Pressable` cards navigating to `ProductDetailScreen`. Keep `Number(s.stock)` numeric checks. |
| `src/Home/Socks.jsx` | Fetches and renders socks catalog cards with stock status & image hover/preview. | `GET /api/v1/products?category=socks` | Same pattern; replace hover second-image swap with carousel/swipe on detail view. |
| `src/Home/Bag.jsx` | Fetches and renders school bag catalog cards with stock status & link to full bag catalog. | `GET /api/v1/products?category=bag` | Same pattern as `Socks.jsx`. |
| `src/Home/ProductView.jsx` | Full product detail view: multi-image gallery switcher, dynamic size pills with stock & price per size, quantity stepper capped at available stock, Add-to-Cart button (redirects guests to `/login`), and Buy Now (adds item & goes to `/checkout`). | `GET /api/v1/products/:id` | Dedicated `ProductDetailScreen`: swipeable `FlatList` image carousel, RN size chips, sticky bottom "Add to Cart" / "Buy Now" bar. |

---

### F. Customer Pages (`src/pages/`)

| File | What It Does | APIs Called | React Native Notes |
|---|---|---|---|
| `src/pages/Products.jsx` | Full searchable/filterable catalog (`/products`), reading `?category=` / `?name=` URL params, with category pills (`All`, `Uniform`, `Bag`, `Socks`, `Stationery`), price sort, and availability filters. | `GET /api/v1/products`, `GET /api/v1/products?category=...`, `GET /api/v1/products/filter?...` | `CatalogScreen`: read React Navigation `route.params`, render `TextInput` search + `FlatList` (`numColumns={2}`). |
| `src/pages/Cart.jsx` | Displays cart items from `useCart()`, inline quantity increment/decrement/remove, clear cart confirmation, stock warnings, itemized summary, and "Proceed to Checkout" CTA. | Uses `CartContext` (`/api/v1/cart*`) | `CartScreen`: `FlatList` of cart rows + sticky checkout footer bar. |
| `src/pages/Checkout.jsx` | Loads saved addresses (`GET /api/v1/users/addresses`), lets user pick or enter address/city/pincode/phone, choose `cod` or `online` (Razorpay), places order (`POST /api/v1/orders`), and for online payments calls `/api/v1/payment/create-order`, opens Razorpay Checkout modal, verifies HMAC via `/api/v1/payment/verify`, or records failure via `/api/v1/payment/failure`. | `/api/v1/users/addresses`, `/api/v1/orders`, `/api/v1/payment/create-order`, `/api/v1/payment/verify`, `/api/v1/payment/failure` | Replace `window.Razorpay` Web script with **`react-native-razorpay`** (`RazorpayCheckout.open(options)`) passing the exact same `order_id`, `key`, `amount`, and sending returned `razorpay_*` fields to `/api/v1/payment/verify`. |
| `src/pages/OrderDetails.jsx` | Displays single order items, delivery details, visual status timeline, invoice PDF download (`generateInvoice`), order cancellation (`PATCH /api/v1/orders/:id/cancel`), and retry payment via Razorpay if payment is pending/failed. | `GET /api/v1/orders/:id`, `PATCH /api/v1/orders/:id/cancel`, `/api/v1/payment/*` | `OrderDetailScreen`: swap `window.Razorpay` for `react-native-razorpay` and `generateInvoice` for native HTML-to-PDF share. |
| `src/pages/Profile.jsx` | Account hub: edit username/email (`PATCH /api/v1/users/update-account`), upload avatar (`PATCH /api/v1/users/update-avatar` multipart FormData), change password (`POST /api/v1/users/change-password`), manage saved addresses (`GET/POST/DELETE /api/v1/users/addresses`), and view customer order history (`GET /api/v1/orders/my-orders`) with invoice PDF download. | `/api/v1/orders/my-orders`, `/api/v1/users/addresses`, `/api/v1/users/update-account`, `/api/v1/users/update-avatar`, `/api/v1/users/change-password`, `/api/v1/users/addresses/:addressId` | Replace `<input type="file">` avatar picker with **`expo-image-picker`** (or `react-native-image-picker`) uploading `FormData` (`uri`, `name`, `type`). |
| `src/pages/Login.jsx` | Password sign-in using `loginId` (mobile number or username) and password; calls `useAuth().login(...)` on success. | `POST /api/v1/users/login` | `LoginScreen`: clean RN form (`TextInput` + `secureTextEntry`) calling the exact same endpoint. |
| `src/pages/Register.jsx` | Multi-step registration: Firebase phone OTP (`RecaptchaVerifier` + `signInWithPhoneNumber`), backend verification (`POST /api/v1/users/verify-mobile` with Firebase ID token), then account details + optional avatar upload (`POST /api/v1/users/register`). | `POST /api/v1/users/verify-mobile`, `POST /api/v1/users/register` | Web `RecaptchaVerifier` does **not** work in native RN; use `@react-native-firebase/auth` `signInWithPhoneNumber(phone)` (Play Integrity / APNs silent verify) or update this flow once backend/Firebase auth work is finalized. |
| `src/pages/ForgetPassword.jsx` | Multi-step password reset: Firebase phone OTP verification followed by backend reset using Firebase ID token (`request-password-reset` & `reset-password`). | `POST /api/v1/users/request-password-reset`, `POST /api/v1/users/reset-password` | Same Firebase native phone-auth replacement as `Register.jsx`. |

---

### G. Admin Panel (`src/pages/Admin.jsx` & `src/Admin/`)
> Note: Many e-commerce teams keep the **Admin panel as the web app** and build the **React Native app primarily for customers**. Include these screens in RN only if store staff need mobile admin management.

| File | What It Does | APIs Called | RN Port Notes |
|---|---|---|---|
| `src/pages/Admin.jsx` | Role-guarded admin wrapper (`user.role === "admin"`), renders 5 top stat cards (users, orders, products, revenue, pending orders) polling every `30s` and switches between `Overview`, `Orders`, `CreateOrder`, `Products`, `UsersTab`. | `/api/v1/admin/get-total-users-count`, `/get-all-orders-count`, `/get-all-products-count`, `/get-total-revenue`, `/get-pending-orders-count` | Bottom/Top Tabs navigator inside an Admin Stack; pause `setInterval` when app goes to background (`AppState`). |
| `src/Admin/constants.js` | Tab metadata (`TABS`), `ORDER_STATUSES`, and badge color lookup tables (`STATUS_COLORS`, `PAYMENT_COLORS`). | None | Map Tailwind classes to hex color objects for RN `View`/`Text` badges. |
| `src/Admin/Overview.jsx` | Loads 6 analytics endpoints in parallel (`overview-stats`, `revenue-over-time`, `revenue-by-category`, `size-demand`, `stock-out-risk`, `orders-by-customer`) and draws charts using `recharts`. | `/api/v1/admin/analytics/*` | Replace `recharts` SVG charts with `victory-native` or `react-native-gifted-charts`. |
| `src/Admin/Orders.jsx` | Active & Completed order buckets, search bar, inline order status/payment updates, refund completion, cancellation, delete, and PDF invoice download. | `/api/v1/orders/admin/grouped`, `/search`, `/:id/status`, `/:id/payment-status`, `/:id/cancel`, `DELETE /:id` | FlatList + RN Modal/BottomSheet pickers for status changes. |
| `src/Admin/CreateOrder.jsx` | Staff form to build offline/manual orders by selecting products/sizes, customer details, payment method, and status. | `GET /api/v1/products`, `POST /api/v1/orders/admin/create` | Scrollable RN form + product picker modal. |
| `src/Admin/Products.jsx` | Admin product cards with expandable size stock rows, low-stock badges, toggle availability, edit, stock modal, and delete. | `GET /api/v1/products`, `PATCH /:id/toggle-availability`, `DELETE /api/v1/products/:id` | FlatList + action sheets. |
| `src/Admin/ProductModal.jsx` | Create/edit product modal managing `name`, `category`, `description`, dynamic `sizes[]` rows, existing cloud image keep/remove, and up to 5 new multipart images. | `POST /api/v1/products`, `PATCH /api/v1/products/:id` | RN Modal + `expo-image-picker` multi-select (`FormData` preserving `existingImages` JSON array + `images` files). |
| `src/Admin/StockModal.jsx` | Quick modal for adjusting stock counts per size on an existing product. | `PATCH /api/v1/products/:id/stock` | RN Modal with numeric `TextInput` steppers. |
| `src/Admin/UsersTab.jsx` | Customer & admin tabs, debounced user search, block/unblock, promote/demote super-admin toggle, reset password, create user, delete user, and open `UserOrdersModal`. | `/api/v1/users/admin/*`, `/api/v1/admin/usersearch` | FlatList + RN action modal. |
| `src/Admin/UserOrdersModal.jsx` | Paginated modal (`page`, `limit=6`) displaying a user's orders + details. | `GET /api/v1/admin/users/:userId/orders?page=...&limit=...` | RN Modal with `FlatList` + "Load More" button. |
| `src/Admin/ConfirmModal .jsx` | Confirmation dialog rendered via `createPortal(..., document.body)`. *(Note exact filename has a space before `.jsx`.)* | None | Replace `createPortal` with React Native `<Modal transparent animationType="fade">` or `Alert.alert(...)`. |
| `src/Admin/Toast.jsx` | Floating corner success/error banner. | None | Replace with `react-native-toast-message` or an animated RN overlay. |

---

### H. Legacy / Unused Files (Do NOT Port to React Native)

These files exist in `Frontend/src/` from early prototyping and are **not imported by `src/main.jsx`** or any active screen:

- `src/App.jsx` — Unused starter router referencing hardcoded `BagDetails` / `UniformDetails`.
- `src/components/ProductCard.jsx` — Unused generic starter card (active cards are rendered inside `Uniform.jsx`, `Socks.jsx`, `Bag.jsx`, `Products.jsx`).
- `src/Home/BagDetails.jsx` — Unused hardcoded demo bag data page.
- `src/Home/UniformDetails.jsx` — Unused hardcoded demo uniform data page.
- `src/Home/UniformSummerBoys.jsx` — Unused hardcoded uniform grid.
- `src/App.css` & `src/assets/react.svg` — Unused Vite template files.
- `@emailjs/browser` in `package.json` — Installed but not imported anywhere.

---

## 3. Recommended Screen & Navigation Structure for React Native

```text
RootNavigator
├── AuthStack (accessible as modal or unauthenticated flow)
│   ├── LoginScreen               <-- pages/Login.jsx
│   ├── RegisterScreen            <-- pages/Register.jsx
│   └── ForgotPasswordScreen      <-- pages/ForgetPassword.jsx
│
├── CustomerTabs (Main App)
│   ├── HomeTab
│   │   ├── HomeScreen            <-- Home/Home.jsx (Hero + Uniform + Socks + Bag)
│   │   ├── CatalogScreen         <-- pages/Products.jsx
│   │   └── ProductDetailScreen   <-- Home/ProductView.jsx
│   ├── CatalogTab                <-- pages/Products.jsx
│   ├── CartTab (badge: cartCount)
│   │   ├── CartScreen            <-- pages/Cart.jsx
│   │   └── CheckoutScreen        <-- pages/Checkout.jsx
│   └── ProfileTab
│       ├── ProfileScreen         <-- pages/Profile.jsx
│       └── OrderDetailScreen     <-- pages/OrderDetails.jsx
│
└── AdminStack (optional, shown only when user.role === "admin")
    ├── AdminOverviewScreen       <-- pages/Admin.jsx + Admin/Overview.jsx
    ├── AdminOrdersScreen         <-- Admin/Orders.jsx + Admin/CreateOrder.jsx
    ├── AdminProductsScreen       <-- Admin/Products.jsx + ProductModal + StockModal
    └── AdminUsersScreen          <-- Admin/UsersTab.jsx + UserOrdersModal
```

---

## 4. Quick Porting Checklist (Web -> React Native)

1. **Storage & Axios (`src/api/axios.js`, `AuthContext.jsx`)**: Swap `localStorage` for `expo-secure-store` / `AsyncStorage`; replace `window.location.href = "/login"` with a React Navigation reset/logout listener; read base URL from `EXPO_PUBLIC_API_URL` (or `react-native-config`).
2. **Backend CORS / Auth Header**: Your backend already reads `Authorization: Bearer <token>` in `verifyjwt`, which works seamlessly on React Native without browser cookies.
3. **Firebase Phone OTP (`Register.jsx`, `ForgetPassword.jsx`)**: Replace Web `RecaptchaVerifier` with `@react-native-firebase/auth` native phone verification (and keep in mind Firebase Auth integration is currently being updated).
4. **Razorpay (`Checkout.jsx`, `OrderDetails.jsx`)**: Swap `<script src="https://checkout.razorpay.com/v1/checkout.js">` for `react-native-razorpay`.
5. **Uploads & PDFs (`Profile.jsx`, `ProductModal.jsx`, `generateInvoice.js`)**: Swap `<input type="file">` for `expo-image-picker` + `FormData`, and swap `jsPDF` + Canvas for `expo-print` + `expo-sharing`.

---

## 5. Required Environment Keys & Backend Payload Conventions

### Environment Variable Names Used by Frontend Code
- `VITE_API_URL` -> map to `EXPO_PUBLIC_API_URL` (used in `src/api/axios.js`)
- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` (used in `src/firebase.js` for web; native RN typically uses `google-services.json` / `GoogleService-Info.plist`)

### Core Data & API Conventions
- **Standard API Envelope**: Backend responses wrap payloads in `{ statusCode, data, message, success }` — frontend reads `res.data.data`.
- **Product Sizes & Stock**: Every product stores `sizes: [{ size, price, stock }]`. Compute availability across sizes with numeric `Number(s.stock) > 0` and keep `isAvailable` checks consistent.
- **Razorpay Key**: No static frontend Razorpay env key is required; the backend `POST /api/v1/payment/create-order` returns the order/key payload dynamically for checkout.
