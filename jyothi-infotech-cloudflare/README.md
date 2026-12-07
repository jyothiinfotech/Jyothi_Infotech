# Jyothi Infotech — Separated Storefront & RBAC Admin Portal (Cloudflare Pages + D1 + Firebase Auth)

## Architecture
- **Customer Storefront (`/` → `public/index.html`)**: Clean public storefront with **no Admin links**. Shoppers browse freely and sign in with their **10-digit Mobile Number** (Firebase Phone OTP) when they tap Add to Cart, Buy Now, or Wishlist.
- **Separate Admin Portal (`/admin` → `public/admin.html`)**: Dedicated admin URL protected by **Firebase Email/Password Auth** + **Cloudflare D1 RBAC**:
  - **Super Admin (`jyothiinfotech1@gmail.com` / `JI-SUPER-01`)**: Full website control — Manage Admins & Admin IDs, Cloud Storage Monitor, Store Intro Editor, Product Inventory (Add/Edit/Remove), and Order Shipping Status.
  - **Inventory Admin (`inventory_admin`)**: Product Inventory (Add/Edit/Remove) and Order Shipping Status updates only.

## Upgrade Steps (On Your Already-Deployed Cloudflare Site)

### 1. Run the RBAC Migration in Cloudflare D1 Console
Open **Cloudflare Dashboard → Storage & Databases → D1 → jyothi-infotech-db → Console**, paste the contents of `migration_v2_admins.sql`, and click **Execute**. This adds the `admins` table and seeds `jyothiinfotech1@gmail.com` (`JI-SUPER-01`) as Super Admin without touching your existing products.

### 2. Enable Firebase Authentication
1. Go to [Firebase Console](https://console.firebase.google.com) → Create or open your project.
2. Go to **Build → Authentication → Sign-in method**:
   - Enable **Email/Password** (for Admins).
   - Enable **Phone** (for Customer Mobile OTP login; note real SMS requires Blaze plan, or add test phone numbers while testing).
3. Go to **Authentication → Users → Add user** and create `jyothiinfotech1@gmail.com` with your chosen strong password.
4. Go to **Authentication → Settings → Authorized domains** and add `jyothi-infotech-store.pages.dev` (and your custom domain if any).
5. Copy your Firebase Web App config into `public/firebase-config.js`.

### 3. Add `FIREBASE_PROJECT_ID` to Cloudflare Pages
In **Cloudflare Dashboard → Workers & Pages → jyothi-infotech-store → Settings → Variables and Secrets**, add:
- **Variable name:** `FIREBASE_PROJECT_ID`
- **Value:** your Firebase Project ID (exact string from `firebase-config.js`)

### 4. Push to GitHub (`main`)
Commit and push the updated files inside `jyothi-infotech-cloudflare/` to `jyothiinfotech/Jyothi_Infotech` (`main` branch). Cloudflare Pages will auto-deploy:
- Public Storefront: `https://jyothi-infotech-store.pages.dev/`
- Separate Admin Portal: `https://jyothi-infotech-store.pages.dev/admin`
