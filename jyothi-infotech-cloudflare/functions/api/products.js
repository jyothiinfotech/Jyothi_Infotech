// Cloudflare Pages Function: /api/products
// GET  -> Public product catalog (search, category, sort)
// POST -> Requires super_admin or inventory_admin

import { corsHeaders, requireAdminRole } from "./_auth_helper.js";

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const category = url.searchParams.get("category");
    const search = url.searchParams.get("search");
    const sort = url.searchParams.get("sort") || "popular";

    let query = "SELECT * FROM products WHERE 1=1";
    const bindings = [];

    if (category && category !== "All") {
      query += " AND category = ?";
      bindings.push(category);
    }

    if (search && search.trim()) {
      query += " AND (LOWER(title) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(category) LIKE ?)";
      const pattern = `%${search.trim().toLowerCase()}%`;
      bindings.push(pattern, pattern, pattern);
    }

    const sortMap = {
      popular: "reviews_count DESC",
      price_asc: "price ASC",
      price_desc: "price DESC",
      rating: "rating DESC",
      discount: "((mrp - price) * 1.0 / mrp) DESC",
    };
    query += ` ORDER BY ${sortMap[sort] || sortMap.popular}`;

    const stmt = env.DB.prepare(query);
    const { results } = bindings.length ? await stmt.bind(...bindings).all() : await stmt.all();

    const products = results.map((row) => ({
      ...row,
      assured: Boolean(row.assured),
      highlights: JSON.parse(row.highlights || "[]"),
      specs: JSON.parse(row.specs || "{}"),
    }));

    return new Response(JSON.stringify({ products }), { headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}

export async function onRequestPost({ request, env }) {
  const auth = await requireAdminRole(request, env, ["super_admin", "inventory_admin"]);
  if (auth.error) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status, headers: corsHeaders });
  }

  try {
    const body = await request.json();
    const { title, brand, category, price, mrp, stock = 10, image = "/assets/laptop.jpg", highlights = [], specs = {}, description = "" } = body;

    if (!title || !brand || !category || !price || !mrp) {
      return new Response(JSON.stringify({ error: "Missing required product fields" }), { status: 400, headers: corsHeaders });
    }

    const sku = `JI-${category.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`;
    const result = await env.DB.prepare(
      `INSERT INTO products (sku, title, brand, category, price, mrp, stock, image, highlights, specs, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(sku, title, brand, category, Number(price), Number(mrp), Number(stock), image, JSON.stringify(highlights), JSON.stringify(specs), description)
      .run();

    return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id, sku }), { status: 201, headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}
