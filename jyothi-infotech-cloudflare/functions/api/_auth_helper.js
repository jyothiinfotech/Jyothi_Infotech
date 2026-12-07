// Shared RBAC & Firebase ID Token verification helper for Cloudflare Pages Functions
// Verifies the Firebase ID token using Google's public JWK certs and checks the admin's role in D1.

export const corsHeaders = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function decodeBase64Url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const bin = atob(padded);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function verifyFirebaseIdToken(token, projectId) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Malformed Firebase token");

  const header = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[1])));

  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < now) throw new Error("Session expired. Please sign in again.");
  if (projectId && payload.aud !== projectId) throw new Error("Token project mismatch");
  if (projectId && payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error("Invalid token issuer");
  }

  // Verify RS256 signature against Google's official Firebase JWK endpoint
  const jwksRes = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
  if (!jwksRes.ok) throw new Error("Unable to verify Firebase signing keys");
  const { keys } = await jwksRes.json();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) throw new Error("Unknown Firebase signing key");

  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = decodeBase64Url(parts[2]);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, signature, data);
  if (!valid) throw new Error("Invalid Firebase token signature");

  return payload;
}

export async function requireAdminRole(request, env, allowedRoles = ["super_admin", "inventory_admin"]) {
  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return { error: "Authentication required", status: 401 };
  }

  const token = authHeader.slice(7).trim();
  if (!env.FIREBASE_PROJECT_ID) {
    return { error: "Server missing FIREBASE_PROJECT_ID environment variable", status: 500 };
  }

  let payload;
  try {
    payload = await verifyFirebaseIdToken(token, env.FIREBASE_PROJECT_ID);
  } catch (err) {
    return { error: err.message || "Invalid session token", status: 401 };
  }

  const email = (payload.email || "").toLowerCase();
  if (!email) return { error: "Token missing email claim", status: 401 };

  const admin = await env.DB.prepare(
    "SELECT id, admin_id, email, name, role, active FROM admins WHERE LOWER(email) = ?"
  ).bind(email).first();

  if (!admin || !admin.active) {
    return { error: "Account is not an active Jyothi Infotech admin", status: 403 };
  }

  if (!allowedRoles.includes(admin.role)) {
    return { error: "Insufficient permissions: Super Admin access required", status: 403 };
  }

  return { admin };
}
