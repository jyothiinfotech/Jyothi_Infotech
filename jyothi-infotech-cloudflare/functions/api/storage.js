// Cloudflare Pages Function: /api/storage
// Super Admin only: PRAGMA-free D1 storage measurement & record counts

import { corsHeaders, requireAdminRole } from "./_auth_helper.js";

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function onRequestGet({ request, env }) {
  const auth = await requireAdminRole(request, env, ["super_admin"]);
  if (auth.error) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status, headers: corsHeaders });
  }

  try {
    const [p, o, u, a, r, s] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS count, COALESCE(SUM(LENGTH(sku)+LENGTH(title)+LENGTH(brand)+LENGTH(category)+LENGTH(image)+LENGTH(highlights)+LENGTH(specs)+LENGTH(description)), 0) AS bytes FROM products").first(),
      env.DB.prepare("SELECT COUNT(*) AS count, COALESCE(SUM(LENGTH(id)+LENGTH(customer_mobile)+LENGTH(customer_name)+LENGTH(shipping_address)+LENGTH(city)+LENGTH(state)+LENGTH(pincode)+LENGTH(payment_method)), 0) AS bytes FROM orders").first(),
      env.DB.prepare("SELECT COUNT(*) AS count, COALESCE(SUM(LENGTH(mobile)+LENGTH(name)), 0) AS bytes FROM users").first(),
      env.DB.prepare("SELECT COUNT(*) AS count, COALESCE(SUM(LENGTH(admin_id)+LENGTH(email)+LENGTH(name)+LENGTH(role)), 0) AS bytes FROM admins").first(),
      env.DB.prepare("SELECT COUNT(*) AS count, COALESCE(SUM(LENGTH(author)+LENGTH(comment)), 0) AS bytes FROM reviews").first(),
      env.DB.prepare("SELECT COUNT(*) AS count, COALESCE(SUM(LENGTH(key)+LENGTH(value)), 0) AS bytes FROM store_settings").first(),
    ]);

    const rawBytes =
      Number(p?.bytes || 0) +
      Number(o?.bytes || 0) +
      Number(u?.bytes || 0) +
      Number(a?.bytes || 0) +
      Number(r?.bytes || 0) +
      Number(s?.bytes || 0);
    const d1UsedBytes = Math.max(32768, Math.round(rawBytes * 1.8) + 24576);
    const d1LimitBytes = 5 * 1024 * 1024 * 1024;

    return new Response(
      JSON.stringify({
        d1UsedBytes,
        d1LimitBytes,
        counts: {
          products: Number(p?.count || 0),
          orders: Number(o?.count || 0),
          users: Number(u?.count || 0),
          admins: Number(a?.count || 0),
        },
      }),
      { headers: corsHeaders }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}
