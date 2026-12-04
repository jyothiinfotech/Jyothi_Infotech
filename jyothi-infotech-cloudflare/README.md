# Jyothi Infotech — Custom E-Commerce Platform (Cloudflare Pages + D1)

Full-stack e-commerce storefront with a Store Intro landing page, open customer browsing with **mobile-number-gated checkout/wishlist**, and a full **Admin Control Panel** featuring live **Cloudflare D1 storage monitoring**.

## Key Features

- **Store Intro Landing Page**: Editable welcome banner & store story (customizable directly in the Admin Panel or `schema.sql`) with direct entry to the catalog, Customer Login, and Admin Portal.
- **Open Client Storefront + Mobile Number Unique ID**: Visitors browse all products, specs, and delivery checks freely. Attempting to **Buy**, **Add to Cart**, or **Wishlist** prompts a fast **10-digit Mobile Number login** (mobile number acts as the unique customer ID).
- **Admin Login & Full Control Panel**: Protected Admin Portal to **add, edit, and delete products**, **manage orders**, **edit store intro text**, and monitor **Cloudflare D1 & Media Cloud Storage levels** in real time via `/api/storage`.

## Deploy to Cloudflare in 5 Commands

1. **Install Wrangler & log in:**
   ```bash
   npm install
   npx wrangler login
   ```
2. **Create your D1 database:**
   ```bash
   npm run db:create
   ```
   Paste the printed `database_id` into `wrangler.toml`.
3. **Initialize schema & seed products:**
   ```bash
   npm run db:init:local
   npm run db:init:remote
   ```
4. **Run locally:**
   ```bash
   npm run dev
   ```
5. **Deploy to Cloudflare Pages:**
   ```bash
   npm run deploy
   ```
   Bind your D1 database as `DB` under **Pages → Settings → Bindings**, and set `ADMIN_EMAIL` / `ADMIN_PASSWORD` as encrypted environment variables.
