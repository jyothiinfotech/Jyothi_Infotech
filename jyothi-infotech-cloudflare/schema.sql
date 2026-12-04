-- Jyothi Infotech E-Commerce Database Schema for Cloudflare D1 (SQLite)

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL,
  mrp INTEGER NOT NULL,
  rating REAL DEFAULT 4.5,
  reviews_count INTEGER DEFAULT 0,
  stock INTEGER DEFAULT 10,
  assured INTEGER DEFAULT 1,
  image TEXT NOT NULL,
  highlights TEXT NOT NULL, -- JSON array
  specs TEXT NOT NULL,      -- JSON object
  description TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Customers use their 10-digit mobile number as their Unique ID
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mobile TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  role TEXT DEFAULT 'customer', -- 'customer' | 'admin'
  password_hash TEXT,
  salt TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  customer_mobile TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  coupon_code TEXT,
  subtotal INTEGER NOT NULL,
  discount INTEGER DEFAULT 0,
  delivery_fee INTEGER DEFAULT 0,
  total INTEGER NOT NULL,
  status TEXT DEFAULT 'Processing',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL,
  product_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  price INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  author TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS store_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_orders_mobile ON orders(customer_mobile);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);

INSERT OR IGNORE INTO store_settings (key, value) VALUES
('intro_headline', 'Precision Tech & Trusted IT Hardware for Home and Business'),
('intro_body', 'Welcome to Jyothi Infotech — your dedicated partner for genuine laptops, 5G smartphones, creator monitors, and smart accessories. Browse our entire catalog freely, and sign in with your mobile number whenever you are ready to save favorites or place an order.');

INSERT OR IGNORE INTO products (sku, title, brand, category, price, mrp, rating, reviews_count, stock, assured, image, highlights, specs, description) VALUES
('JI-LAP-001', 'AeroBook Pro 14 Intel Core Ultra 7 (16GB RAM / 1TB SSD)', 'AeroTech', 'Laptops', 74990, 99990, 4.7, 342, 18, 1, '/assets/laptop.jpg',
 '["14-inch 2.8K OLED 120Hz Display","16GB LPDDR5X RAM & 1TB NVMe Gen4 SSD","All-metal 1.24 kg chassis, 16-hr battery","Windows 11 Home + 2-Year Onsite Warranty"]',
 '{"Processor":"Intel Core Ultra 7 155H","RAM":"16 GB LPDDR5X","Storage":"1 TB PCIe Gen4 SSD","Display":"14 inch 2.8K OLED 120Hz","Weight":"1.24 kg","Warranty":"2 Years Jyothi Onsite"}',
 'Engineered for developers, creators, and professionals who need desktop-class speed in a featherweight anodized aluminum body.'),

('JI-MOB-002', 'Nova X15 Pro 5G (Midnight Titanium, 256GB, 12GB RAM)', 'NovaMobile', 'Mobiles', 49999, 64999, 4.6, 1284, 34, 1, '/assets/smartphone.jpg',
 '["6.7-inch LTPO AMOLED 120Hz Display","50MP Triple OIS Pro Camera System","5500mAh Battery with 80W Fast Charge","Snapdragon 8 Gen 3 & 5G Dual SIM"]',
 '{"Display":"6.7 inch 1.5K LTPO AMOLED","Processor":"Snapdragon 8 Gen 3","Camera":"50MP + 50MP + 12MP OIS","Battery":"5500 mAh (80W Turbo)","Storage":"256 GB UFS 4.0","OS":"Android 15"}',
 'Flagship 5G performance with aerospace-grade titanium rails, pro-grade low-light photography, and all-day endurance.'),

('JI-AUD-003', 'SonicPulse ANC Studio Wireless Headphones (60H Battery)', 'SonicPulse', 'Audio', 8999, 14999, 4.5, 619, 42, 1, '/assets/headphones.jpg',
 '["48dB Hybrid Active Noise Cancellation","40mm Custom Beryllium Drivers + LDAC","60 Hours Playback with USB-C Fast Charge","Multipoint Bluetooth 5.4 & Plush Memory Foam"]',
 '{"Driver Size":"40 mm Dynamic","ANC Depth":"Up to 48 dB Hybrid","Battery Life":"60 hrs (ANC off) / 42 hrs (ANC on)","Bluetooth":"v5.4 Multipoint","Weight":"248 g","Warranty":"1 Year Replacement"}',
 'Studio-tuned acoustic clarity with adaptive noise cancellation designed for deep focus, travel, and lossless streaming.'),

('JI-MON-004', 'UltraView 27" 4K UHD IPS Creator Monitor (USB-C 90W PD)', 'UltraView', 'Monitors', 28490, 39990, 4.8, 215, 12, 1, '/assets/monitor.jpg',
 '["27-inch 3840x2160 4K IPS Panel","99% sRGB & 95% DCI-P3 Factory Calibrated","Single-cable USB-C with 90W Laptop Charging","Height, Tilt & Pivot Ergonomic Aluminum Stand"]',
 '{"Resolution":"3840 x 2160 (4K UHD)","Panel Type":"IPS Anti-Glare","Color Gamut":"99% sRGB / 95% DCI-P3","Ports":"USB-C 90W PD, 2x HDMI 2.1, DP 1.4","Refresh Rate":"60 Hz / 5ms","Warranty":"3 Years Onsite"}',
 'Crisp pixel density and factory-verified color accuracy with one-cable USB-C docking for clean modern workspaces.'),

('JI-WAT-005', 'PulseFit Apex AMOLED Smartwatch (GPS + Bluetooth Calling)', 'PulseFit', 'Wearables', 4499, 8999, 4.4, 890, 55, 1, '/assets/smartwatch.jpg',
 '["1.96-inch Always-On AMOLED Display (1000 nits)","Built-in Dual-Band GPS & 120+ Sports Modes","24/7 Heart Rate, SpO2 & Sleep Coaching","14-Day Battery Life & 5ATM Water Resistance"]',
 '{"Display":"1.96 inch AMOLED","Water Resistance":"5ATM (50m)","GPS":"Built-in Dual-Band GNSS","Battery":"Up to 14 Days","Calling":"Bluetooth 5.3 Clear Call","Compatibility":"Android & iOS"}',
 'Track workouts, calls, and recovery metrics effortlessly with a bright sapphire-coated display and two-week battery life.'),

('JI-LAP-006', 'WorkStation Z15 Ryzen 7 Business Laptop (16GB / 512GB)', 'AeroTech', 'Laptops', 54990, 72990, 4.5, 198, 15, 1, '/assets/laptop.jpg',
 '["AMD Ryzen 7 8840U 8-Core Processor","15.6-inch FHD Anti-Glare IPS Display","Backlit Keyboard + Fingerprint Reader","Wi-Fi 6E & Full-Size Ethernet + HDMI"]',
 '{"Processor":"AMD Ryzen 7 8840U","RAM":"16 GB DDR5 (Expandable)","Storage":"512 GB NVMe SSD","Display":"15.6 inch FHD IPS","Weight":"1.58 kg","Warranty":"1 Year Onsite"}',
 'Built for office productivity, accounting, and college workloads with rugged hinges and reliable all-day battery.'),

('JI-MOB-007', 'Nova Lite 5G (128GB, 8GB RAM, 6000mAh Battery)', 'NovaMobile', 'Mobiles', 16999, 22999, 4.3, 2140, 68, 1, '/assets/smartphone.jpg',
 '["120Hz FHD+ Punch-Hole Display","64MP AI Dual Camera with Night Mode","Massive 6000mAh Battery + 44W Charger in Box","Clean Ad-Free Android Experience"]',
 '{"Display":"6.67 inch 120Hz AMOLED","Processor":"Dimensity 7200 5G","Camera":"64MP + 8MP","Battery":"6000 mAh (44W)","Storage":"128 GB + MicroSD","OS":"Android 15"}',
 'Unbeatable everyday 5G value combining a smooth 120Hz screen with a two-day battery.'),

('JI-MON-008', 'UltraView Pro 27" QHD 180Hz Gaming Monitor (1ms Fast IPS)', 'UltraView', 'Monitors', 21990, 31990, 4.7, 164, 9, 1, '/assets/monitor.jpg',
 '["2560x1440 QHD Fast IPS 180Hz Refresh Rate","1ms GTG Response + AMD FreeSync Premium","HDR400 Certified with Low Blue Light Mode","Height & Swivel Adjustable Stand"]',
 '{"Resolution":"2560 x 1440 (QHD)","Refresh Rate":"180 Hz","Response Time":"1 ms GTG","Adaptive Sync":"FreeSync Premium / G-Sync Compatible","Ports":"2x HDMI 2.0, 1x DP 1.4","Warranty":"3 Years"}',
 'Fluid competitive gaming visuals with zero ghosting and vibrant HDR color reproduction.');
