// Cloudflare Pages Function: /api/reviews
// Inserts a customer review and recalculates the product's average rating in D1

const corsHeaders = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function onRequestPost({ request, env }) {
  try {
    const { product_id, author, rating, comment } = await request.json();
    if (!product_id || !author || !rating || !comment) {
      return new Response(JSON.stringify({ error: "Missing review fields" }), { status: 400, headers: corsHeaders });
    }

    await env.DB.prepare("INSERT INTO reviews (product_id, author, rating, comment) VALUES (?, ?, ?, ?)")
      .bind(Number(product_id), author.trim(), Number(rating), comment.trim())
      .run();

    const stats = await env.DB.prepare(
      "SELECT AVG(rating) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE product_id = ?"
    ).bind(Number(product_id)).first();

    if (stats && stats.cnt > 0) {
      await env.DB.prepare("UPDATE products SET rating = ROUND(?, 1), reviews_count = reviews_count + 1 WHERE id = ?")
        .bind(stats.avg_rating, Number(product_id))
        .run();
    }

    return new Response(JSON.stringify({ success: true }), { status: 201, headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}
