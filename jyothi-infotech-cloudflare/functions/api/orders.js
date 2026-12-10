// Cloudflare Pages Function: /api/orders
// GET ?mobile=9876543210 -> Customer's own order history
// GET (no mobile)        -> All orders (requires super_admin or inventory_admin)
// POST                   -> Customer checkout & stock deduction
// PUT                    -> Update order shipping status (requires super_admin or inventory_admin)

import { corsHeaders, requireAdminRole } from "./_auth_helper.js";

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const mobile = (url.searchParams.get("mobile") || "").replace(/\D/g, "");

    let orders;
    if (mobile) {
      const res = await env.DB.prepare("SELECT * FROM orders WHERE customer_mobile = ? ORDER BY created_at DESC LIMIT 50")
        .bind(mobile).all();
      orders = res.results;
    } else {
      const auth = await requireAdminRole(request, env, ["super_admin", "inventory_admin"]);
      if (auth.error) {
        return new Response(JSON.stringify({ error: auth.error }), { status: auth.status, headers: corsHeaders });
      }
      const res = await env.DB.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 100").all();
      orders = res.results;
    }

    const { results: items } = await env.DB.prepare("SELECT * FROM order_items").all();
    const itemsByOrder = {};
    for (const item of items) {
      if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
      itemsByOrder[item.order_id].push(item);
    }

    const enriched = orders.map((o) => ({ ...o, items: itemsByOrder[o.id] || [] }));
    return new Response(JSON.stringify({ orders: enriched }), { headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const { customer_name, customer_mobile, shipping_address, city, state, pincode, payment_method, coupon_code = "", items = [] } = body;

    if (!customer_name || !customer_mobile || !shipping_address || !pincode || !items.length) {
      return new Response(JSON.stringify({ error: "Incomplete order details" }), { status: 400, headers: corsHeaders });
    }

    const orderId = `JI${Date.now().toString().slice(-8)}`;
    let subtotal = 0;
    const verifiedItems = [];

    for (const item of items) {
      const product = await env.DB.prepare("SELECT id, title, price, stock FROM products WHERE id = ?").bind(item.product_id).first();
      if (!product) {
        return new Response(JSON.stringify({ error: `Product ${item.product_id} not found` }), { status: 404, headers: corsHeaders });
      }
      if (product.stock < item.quantity) {
        return new Response(JSON.stringify({ error: `Insufficient stock for ${product.title}` }), { status: 409, headers: corsHeaders });
      }
      subtotal += product.price * item.quantity;
      verifiedItems.push({ ...product, quantity: item.quantity });
    }

    let discount = 0;
    const code = (coupon_code || "").trim().toUpperCase();
    if (code === "JYOTHI10") discount = Math.min(Math.round(subtotal * 0.1), 5000);
    if (code === "WELCOME500" && subtotal >= 2000) discount = 500;

    const freeThreshold = Number(env.FREE_SHIPPING_THRESHOLD || 499);
    const deliveryFee = subtotal - discount >= freeThreshold ? 0 : 49;
    const total = Math.max(0, subtotal - discount + deliveryFee);

    const statements = [
      env.DB.prepare(
        `INSERT INTO orders (id, customer_mobile, customer_name, shipping_address, city, state, pincode, payment_method, coupon_code, subtotal, discount, delivery_fee, total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(orderId, customer_mobile, customer_name, shipping_address, city, state, pincode, payment_method, code, subtotal, discount, deliveryFee, total),
      env.DB.prepare(
        `UPDATE users SET name = COALESCE(NULLIF(?, ''), name), city = ?, pincode = ? WHERE mobile = ?`
      ).bind(customer_name, city, pincode, customer_mobile),
    ];

    for (const item of verifiedItems) {
      statements.push(
        env.DB.prepare("INSERT INTO order_items (order_id, product_id, title, price, quantity) VALUES (?, ?, ?, ?, ?)")
          .bind(orderId, item.id, item.title, item.price, item.quantity),
        env.DB.prepare("UPDATE products SET stock = stock - ? WHERE id = ?")
          .bind(item.quantity, item.id)
      );
    }

    await env.DB.batch(statements);
    return new Response(JSON.stringify({ success: true, orderId, total }), { status: 201, headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}

export async function onRequestPut({ request, env }) {
  const auth = await requireAdminRole(request, env, ["super_admin", "inventory_admin"]);
  if (auth.error) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status, headers: corsHeaders });
  }

  try {
    const { orderId, status } = await request.json();
    const allowed = ["Processing", "Shipped", "Delivered", "Cancelled"];
    if (!orderId || !allowed.includes(status)) {
      return new Response(JSON.stringify({ error: "Invalid orderId or status" }), { status: 400, headers: corsHeaders });
    }
    await env.DB.prepare("UPDATE orders SET status = ? WHERE id = ?").bind(status, orderId).run();
    return new Response(JSON.stringify({ success: true }), { headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}
