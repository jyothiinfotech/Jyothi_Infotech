// Cloudflare Pages Function: /api/auth
// Two login modes:
// 1. Customer login via unique 10-digit mobile number (auto-registers new mobile numbers)
// 2. Admin login via admin email & password (configure ADMIN_EMAIL / ADMIN_PASSWORD in Cloudflare Secrets)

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
    const { type, mobile, name, email, password } = await request.json();

    if (type === "admin") {
      const expectedEmail = (env.ADMIN_EMAIL || "admin@jyothiinfotech.com").toLowerCase();
      const expectedPass = env.ADMIN_PASSWORD || "admin123";
      if ((email || "").trim().toLowerCase() !== expectedEmail || password !== expectedPass) {
        return new Response(JSON.stringify({ error: "Invalid admin credentials" }), { status: 401, headers: corsHeaders });
      }
      return new Response(
        JSON.stringify({ success: true, user: { name: "Store Admin", email: expectedEmail, role: "admin" } }),
        { headers: corsHeaders }
      );
    }

    if (type === "customer") {
      const cleanMobile = (mobile || "").replace(/\D/g, "");
      if (!/^[6-9][0-9]{9}$/.test(cleanMobile)) {
        return new Response(JSON.stringify({ error: "Enter a valid 10-digit Indian mobile number" }), { status: 400, headers: corsHeaders });
      }

      let user = await env.DB.prepare("SELECT id, mobile, name, role FROM users WHERE mobile = ?")
        .bind(cleanMobile).first();

      if (!user) {
        const displayName = (name || "").trim() || `Customer ${cleanMobile.slice(-4)}`;
        await env.DB.prepare("INSERT INTO users (mobile, name, role) VALUES (?, ?, 'customer')")
          .bind(cleanMobile, displayName).run();
        user = await env.DB.prepare("SELECT id, mobile, name, role FROM users WHERE mobile = ?")
          .bind(cleanMobile).first();
      }

      return new Response(JSON.stringify({ success: true, user }), { headers: corsHeaders });
    }

    return new Response(JSON.stringify({ error: "Invalid login type" }), { status: 400, headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}
