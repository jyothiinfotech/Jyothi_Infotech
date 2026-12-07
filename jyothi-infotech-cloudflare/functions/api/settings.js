// Cloudflare Pages Function: /api/settings
// GET -> Publicly returns Store Intro headline & body
// PUT -> Super Admin only: updates Store Intro content

import { corsHeaders, requireAdminRole } from "./_auth_helper.js";

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function onRequestGet({ env }) {
  try {
    const { results } = await env.DB.prepare("SELECT key, value FROM store_settings").all();
    const settings = {};
    for (const row of results) settings[row.key] = row.value;
    return new Response(JSON.stringify({ settings }), { headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}

export async function onRequestPut({ request, env }) {
  const auth = await requireAdminRole(request, env, ["super_admin"]);
  if (auth.error) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status, headers: corsHeaders });
  }

  try {
    const { intro_headline, intro_body } = await request.json();
    const stmts = [];
    if (intro_headline) {
      stmts.push(env.DB.prepare("INSERT OR REPLACE INTO store_settings (key, value) VALUES ('intro_headline', ?)").bind(intro_headline.trim()));
    }
    if (intro_body) {
      stmts.push(env.DB.prepare("INSERT OR REPLACE INTO store_settings (key, value) VALUES ('intro_body', ?)").bind(intro_body.trim()));
    }
    if (stmts.length) await env.DB.batch(stmts);
    return new Response(JSON.stringify({ success: true }), { headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
  }
}
