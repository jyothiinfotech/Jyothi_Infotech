// Cloudflare Pages Function: /api/admins
// GET ?me=1 -> Returns logged-in admin's profile & role (any active admin)
// GET       -> Lists all admins (Super Admin only)
// POST      -> Creates a new admin (Super Admin only)
// PUT       -> Updates Admin ID, name, role, or active status (Super Admin only)
// DELETE    -> Removes an admin (Super Admin only, prevents removing self)

import { corsHeaders, requireAdminRole } from "./_auth_helper.js";

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const isMe = url.searchParams.get("me") === "1";

  const auth = await requireAdminRole(
    request,
    env,
    isMe ? ["super_admin", "inventory_admin"] : ["super_admin"]
  );
  if (auth.error) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status, headers: corsHeaders });
  }

  if (isMe) {
    return new Response(JSON.stringify({ admin: auth.admin }), { headers: corsHeaders });
  }

  const { results } = await env.DB.prepare(
    "SELECT id, admin_id, email, name, role, active, created_at FROM admins ORDER BY id ASC"
  ).all();
  return new Response(JSON.stringify({ admins: results }), { headers: corsHeaders });
}

export async function onRequestPost({ request, env }) {
  const auth = await requireAdminRole(request, env, ["super_admin"]);
  if (auth.error) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status, headers: corsHeaders });
  }

  try {
    const { admin_id, email, name, role = "inventory_admin" } = await request.json();
    if (!admin_id || !email || !name) {
      return new Response(JSON.stringify({ error: "admin_id, email, and name are required" }), { status: 400, headers: corsHeaders });
    }
    if (!["super_admin", "inventory_admin"].includes(role)) {
      return new Response(JSON.stringify({ error: "Invalid role" }), { status: 400, headers: corsHeaders });
    }

    await env.DB.prepare(
      "INSERT INTO admins (admin_id, email, name, role, active) VALUES (?, ?, ?, ?, 1)"
    ).bind(admin_id.trim().toUpperCase(), email.trim().toLowerCase(), name.trim(), role).run();

    return new Response(JSON.stringify({ success: true }), { status: 201, headers: corsHeaders });
  } catch (err) {
    const status = err.message.includes("UNIQUE") ? 409 : 500;
    return new Response(JSON.stringify({ error: status === 409 ? "Admin ID or email already exists" : err.message }), { status, headers: corsHeaders });
  }
}

export async function onRequestPut({ request, env }) {
  const auth = await requireAdminRole(request, env, ["super_admin"]);
  if (auth.error) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status, headers: corsHeaders });
  }

  try {
    const { id, admin_id, name, role, active } = await request.json();
    if (!id) return new Response(JSON.stringify({ error: "Admin record id is required" }), { status: 400, headers: corsHeaders });

    await env.DB.prepare(
      `UPDATE admins
       SET admin_id = COALESCE(?, admin_id),
           name = COALESCE(?, name),
           role = COALESCE(?, role),
           active = COALESCE(?, active)
       WHERE id = ?`
    ).bind(
      admin_id ? admin_id.trim().toUpperCase() : null,
      name ? name.trim() : null,
      role || null,
      active !== undefined ? (active ? 1 : 0) : null,
      Number(id)
    ).run();

    return new Response(JSON.stringify({ success: true }), { headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}

export async function onRequestDelete({ request, env }) {
  const auth = await requireAdminRole(request, env, ["super_admin"]);
  if (auth.error) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status, headers: corsHeaders });
  }

  try {
    const { id } = await request.json();
    if (Number(id) === Number(auth.admin.id)) {
      return new Response(JSON.stringify({ error: "You cannot delete your own Super Admin account" }), { status: 400, headers: corsHeaders });
    }
    await env.DB.prepare("DELETE FROM admins WHERE id = ?").bind(Number(id)).run();
    return new Response(JSON.stringify({ success: true }), { headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}
