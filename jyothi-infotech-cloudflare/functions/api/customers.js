// Cloudflare Pages Function: /api/customers
// GET  -> Super Admin only: list all captured customers with order count & total spent
// POST -> Verified Customer Phone OTP login/registration: verifies Firebase ID token, saves/updates customer in D1

import { corsHeaders, requireAdminRole, verifyFirebaseIdToken } from "./_auth_helper.js";

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function onRequestGet({ request, env }) {
  const auth = await requireAdminRole(request, env, ["super_admin"]);
  if (auth.error) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status, headers: corsHeaders });
  }

  try {
    const { results } = await env.DB.prepare(`
      SELECT
        u.id,
        u.mobile,
        u.name,
        u.email,
        u.city,
        u.pincode,
        COALESCE(u.verified, 1) AS verified,
        u.created_at,
        u.last_login_at,
        COUNT(o.id) AS orders_count,
        COALESCE(SUM(o.total), 0) AS total_spent
      FROM users u
      LEFT JOIN orders o ON o.customer_mobile = u.mobile
      WHERE u.role = 'customer'
      GROUP BY u.id
      ORDER BY COALESCE(u.last_login_at, u.created_at) DESC
      LIMIT 500
    `).all();

    return new Response(JSON.stringify({ customers: results }), { headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const authHeader = request.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "OTP verification token required" }), { status: 401, headers: corsHeaders });
    }
    if (!env.FIREBASE_PROJECT_ID) {
      return new Response(JSON.stringify({ error: "Server missing FIREBASE_PROJECT_ID" }), { status: 500, headers: corsHeaders });
    }

    const token = authHeader.slice(7).trim();
    const payload = await verifyFirebaseIdToken(token, env.FIREBASE_PROJECT_ID);

    // Firebase Phone Auth puts verified E.164 phone in payload.phone_number (e.g., +919876543210)
    const rawPhone = (payload.phone_number || "").replace(/\D/g, "");
    const mobile = rawPhone.length > 10 ? rawPhone.slice(-10) : rawPhone;
    if (!/^[6-9][0-9]{9}$/.test(mobile)) {
      return new Response(JSON.stringify({ error: "Verified Indian 10-digit mobile number not found in token" }), { status: 400, headers: corsHeaders });
    }

    const body = await request.json().catch(() => ({}));
    const nameInput = (body.name || "").trim();
    const emailInput = (body.email || "").trim().toLowerCase() || null;

    const existing = await env.DB.prepare("SELECT id, mobile, name, email, verified FROM users WHERE mobile = ?")
      .bind(mobile).first();

    if (existing) {
      await env.DB.prepare(`
        UPDATE users
        SET name = COALESCE(NULLIF(?, ''), name),
            email = COALESCE(?, email),
            firebase_uid = ?,
            verified = 1,
            last_login_at = CURRENT_TIMESTAMP
        WHERE mobile = ?
      `).bind(nameInput, emailInput, payload.user_id || payload.sub || null, mobile).run();

      const updated = await env.DB.prepare("SELECT id, mobile, name, email, verified, created_at, last_login_at FROM users WHERE mobile = ?")
        .bind(mobile).first();
      return new Response(JSON.stringify({ success: true, isNewUser: false, user: updated }), { headers: corsHeaders });
    }

    const displayName = nameInput || `Customer ${mobile.slice(-4)}`;
    await env.DB.prepare(`
      INSERT INTO users (mobile, name, email, role, firebase_uid, verified, last_login_at)
      VALUES (?, ?, ?, 'customer', ?, 1, CURRENT_TIMESTAMP)
    `).bind(mobile, displayName, emailInput, payload.user_id || payload.sub || null).run();

    const created = await env.DB.prepare("SELECT id, mobile, name, email, verified, created_at, last_login_at FROM users WHERE mobile = ?")
      .bind(mobile).first();
    return new Response(JSON.stringify({ success: true, isNewUser: true, user: created }), { status: 201, headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || "OTP verification failed" }), { status: 401, headers: corsHeaders });
  }
}
