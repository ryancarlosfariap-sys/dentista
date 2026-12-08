const COOKIE = "delicatta_admin";
const SESSION_SECONDS = 60 * 60 * 8;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
}
function base64url(bytes) {
  let binary = ""; for (const b of new Uint8Array(bytes)) binary += String.fromCharCode(b);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function fromBase64url(value) {
  const s = value.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(s + "=".repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
async function validSession(request, env) {
  if (!env.AUTH_SECRET) return false;
  const cookieHeader = request.headers.get("Cookie") || "";
  const token = cookieHeader.split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = await sign(payload, env.AUTH_SECRET);
  if (signature.length !== expected.length) return false;
  let diff = 0; for (let i = 0; i < signature.length; i++) diff |= signature.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return false;
  try { const data = JSON.parse(new TextDecoder().decode(fromBase64url(payload))); return data.exp > Math.floor(Date.now() / 1000); } catch { return false; }
}
function cookie(value, maxAge) { return `${COOKIE}=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`; }
async function ensureTable(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS site_content (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
}
async function readContent(env) {
  await ensureTable(env);
  const row = await env.DB.prepare("SELECT data FROM site_content WHERE id = 1").first();
  if (!row) return { texts: {}, images: {} };
  try { return JSON.parse(row.data); } catch { return { texts: {}, images: {} }; }
}
async function saveContent(env, data) {
  await ensureTable(env);
  const safe = { texts: {}, images: {} };
  if (!data || typeof data !== "object") throw new Error("invalid");
  for (const [key, value] of Object.entries(data.texts || {})) if (typeof value === "string" && value.length <= 5000) safe.texts[key] = value;
  for (const [key, value] of Object.entries(data.images || {})) if (typeof value === "string" && value.startsWith("/api/images/") && value.length <= 500) safe.images[key] = value;
  await env.DB.prepare("INSERT INTO site_content (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at").bind(JSON.stringify(safe), new Date().toISOString()).run();
}
export async function onRequest({ request, env }) {
  const path = new URL(request.url).pathname.replace(/^\/api\/?/, "");
  if (path === "content" && request.method === "GET") {
    try { const data = await readContent(env); return json({ texts: data.texts || {}, images: data.images || {} }); }
    catch { return json({ error: "storage_not_configured" }, 503); }
  }
  if (path === "admin/login" && request.method === "POST") {
    if (!env.ADMIN_PASSWORD || !env.AUTH_SECRET) return json({ error: "admin_not_configured" }, 503);
    let body; try { body = await request.json(); } catch { return json({ error: "invalid_request" }, 400); }
    const supplied = String(body.password || "");
    if (supplied.length > 256 || supplied.length !== env.ADMIN_PASSWORD.length) return json({ error: "unauthorized" }, 401);
    let diff = 0; for (let i = 0; i < supplied.length; i++) diff |= supplied.charCodeAt(i) ^ env.ADMIN_PASSWORD.charCodeAt(i);
    if (diff !== 0) return json({ error: "unauthorized" }, 401);
    const payload = base64url(new TextEncoder().encode(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })));
    const signature = await sign(payload, env.AUTH_SECRET);
    return json({ ok: true }, 200, { "Set-Cookie": cookie(payload + "." + signature, SESSION_SECONDS) });
  }
  if (path === "admin/logout" && request.method === "POST") return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });
  if (path.startsWith("images/") && request.method === "GET") {
    const key = path.slice("images/".length);
    if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(key)) return json({ error: "not_found" }, 404);
    const object = await env.IMAGES.get(key);
    if (!object) return json({ error: "not_found" }, 404);
    return new Response(object.body, { headers: { "Content-Type": object.httpMetadata?.contentType || "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  }
  if (path.startsWith("admin/")) {
    if (!(await validSession(request, env))) return json({ error: "unauthorized" }, 401);
    if (path === "admin/content" && request.method === "GET") {
      try { return json(await readContent(env)); } catch { return json({ error: "storage_not_configured" }, 503); }
    }
    if (path === "admin/content" && request.method === "PUT") {
      let data; try { data = await request.json(); } catch { return json({ error: "invalid_request" }, 400); }
      try { await saveContent(env, data); return json({ ok: true }); } catch { return json({ error: "save_failed" }, 500); }
    }
    if (path === "admin/upload" && request.method === "POST") {
      const form = await request.formData(); const file = form.get("file");
      if (!(file instanceof File)) return json({ error: "missing_file" }, 400);
      const types = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
      if (!types[file.type] || file.size > MAX_IMAGE_BYTES || file.size === 0) return json({ error: "invalid_image" }, 400);
      const key = crypto.randomUUID() + "." + types[file.type];
      await env.IMAGES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
      return json({ url: "/api/images/" + key });
    }
  }
  return json({ error: "not_found" }, 404);
}