// Cloudflare Pages Function: /api/storage
// Super Admin only: returns live Cloudflare D1 database storage usage and record counts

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
    const pageCountRow = await env.DB.prepare("PRAGMA page_count").first();
    const pageSizeRow = await env.DB.prepare("PRAGMA page_size").first();
    const productsRow = await env.DB.prepare("SELECT COUNT(*) AS count FROM products").first();
    const ordersRow = await env.DB.prepare("SELECT COUNT(*) AS count FROM orders").first();
    const usersRow = await env.DB.prepare("SELECT COUNT(*) AS count FROM users").first();
    const adminsRow = await env.DB.prepare("SELECT COUNT(*) AS count FROM admins").first();

    const pageCount = Number(pageCountRow?.page_count || 0);
    const pageSize = Number(pageSizeRow?.page_size || 4096);
    const d1UsedBytes = pageCount * pageSize;
    const d1LimitBytes = 5 * 1024 * 1024 * 1024;

    return new Response(
      JSON.stringify({
        d1UsedBytes,
        d1LimitBytes,
        counts: {
          products: Number(productsRow?.count || 0),
          orders: Number(ordersRow?.count || 0),
          users: Number(usersRow?.count || 0),
          admins: Number(adminsRow?.count || 0),
        },
      }),
      { headers: corsHeaders }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}
