const BASE = "https://api.docksys.xyz";

async function request(path, options) {
  const key = process.env.DOCKSYS_API_KEY;
  if (!key) throw new Error("DOCKSYS_API_KEY is missing from Railway Variables.");
  const response = await fetch(BASE + path, {
    ...options,
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", Accept: "application/json", ...(options?.headers || {}) },
    signal: AbortSignal.timeout(15000)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(String(body.message || body.error || ("Dock API returned HTTP " + response.status)).slice(0, 300));
  return body.data || body;
}

async function createDockSession({ pid, clientId, guildId }) {
  if (!process.env.DOCKSYS_API_KEY || !pid) throw new Error("Add DOCKSYS_API_KEY and DOCK_PID to Railway Variables.");
  const data = await request("/api/v1/verify/session", { method: "POST", body: JSON.stringify({ pid, clientId, guildId }) });
  const sid = data.sid || data.sessionId || data.id;
  const verificationUrl = data.verificationUrl || data.verifyUrl || data.url;
  if (!sid || !verificationUrl || !/^https:\/\//i.test(verificationUrl)) throw new Error("Dock returned an unexpected session response. Please check the Dock API response format.");
  return { sid: String(sid), verificationUrl };
}

async function getDockSession(sid) {
  return request("/api/v1/verify/session/" + encodeURIComponent(sid), { method: "GET" });
}

module.exports = { createDockSession, getDockSession };