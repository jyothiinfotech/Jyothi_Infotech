// Cloudflare Pages Function: /api/products/:id
// Supports GET (product details + reviews), PUT (update stock/price), DELETE

const corsHeaders = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function onRequestGet({ params, env }) {
  try {
    const id = Number(params.id);
    const product = await env.DB.prepare("SELECT * FROM products WHERE id = ?").bind(id).first();
    if (!product) {
      return new Response(JSON.stringify({ error: "Product not found" }), { status: 404, headers: corsHeaders });
    }

    const { results: reviews } = await env.DB.prepare(
      "SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC"
    ).bind(id).all();

    return new Response(
      JSON.stringify({
        product: {
          ...product,
          assured: Boolean(product.assured),
          highlights: JSON.parse(product.highlights || "[]"),
          specs: JSON.parse(product.specs || "{}"),
        },
        reviews,
      }),
      { headers: corsHeaders }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}

export async function onRequestPut({ params, request, env }) {
  try {
    const id = Number(params.id);
    const { price, mrp, stock } = await request.json();
    await env.DB.prepare("UPDATE products SET price = COALESCE(?, price), mrp = COALESCE(?, mrp), stock = COALESCE(?, stock) WHERE id = ?")
      .bind(price ?? null, mrp ?? null, stock ?? null, id)
      .run();
    return new Response(JSON.stringify({ success: true }), { headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}

export async function onRequestDelete({ params, env }) {
  try {
    const id = Number(params.id);
    await env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
    return new Response(JSON.stringify({ success: true }), { headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}
