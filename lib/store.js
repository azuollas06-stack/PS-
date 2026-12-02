// Upstash Redis per REST – be papildomų paketų.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(...cmd) {
  if (!URL_ || !TOKEN) throw new Error("no-store");
  const r = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

// Rungtynės: pirmos – dabartinės (joms priimami spėjimai), kitos – archyvas admin puslapiui.
const MATCHES = [
  { id: "2026-12-09", label: "Trečiadienis, gruodžio 9 d. 11:45", kick: "2026-12-09T11:45:00+02:00" },
  { id: "2026-12-01", label: "Antradienis, gruodžio 1 d. 11:45 (4:5)", kick: "2026-12-01T11:45:00+02:00" },
];
const CURRENT = MATCHES[0].id;
const KICK = new Date(MATCHES[0].kick).getTime();
const PLAYERS = ["bertasius", "lekavicius", "ibatulinas", "paksas", "zabitis", "peciulis"];
const keys = m => ({ preds: "psg:" + m + ":preds", mvp: "psg:" + m + ":mvp", result: "psg:" + m + ":result" });
const K = keys(CURRENT);

function body(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch (e) { return {}; } }
  return req.body;
}
const toObj = arr => { const o = {}; for (let i = 0; arr && i < arr.length; i += 2) o[arr[i]] = arr[i + 1]; return o; };

module.exports = { redis, KICK, PLAYERS, K, keys, MATCHES, CURRENT, body, toObj };
