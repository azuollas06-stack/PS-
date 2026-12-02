const crypto = require("crypto");
const { redis, PLAYERS, keys, MATCHES, CURRENT, body, toObj } = require("../lib/store");
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
module.exports = async (req, res) => {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return res.status(500).json({ ok: false, error: "no-password" });
  const d = body(req);
  const key = req.headers["x-admin-key"] || d.key || "";
  if (!same(key, pass)) return res.status(401).json({ ok: false, error: "auth" });
  res.setHeader("Cache-Control", "no-store");
  const want = String((req.query && req.query.m) || d.m || CURRENT);
  const m = MATCHES.some(x => x.id === want) ? want : CURRENT;
  const K = keys(m);
  try {
    if (req.method === "POST") {
      if (d.action === "result") {
        const a = parseInt(d.a, 10), b = parseInt(d.b, 10);
        if (!(a >= 0 && b >= 0)) return res.status(400).json({ ok: false });
        await redis("SET", K.result, JSON.stringify({ a, b }));
      } else if (d.action === "clearResult") {
        await redis("DEL", K.result);
      } else if (d.action === "delete" && d.ig) {
        await redis("HDEL", K.preds, String(d.ig));
      }
    }
    const [p, m, r] = await Promise.all([redis("HGETALL", K.preds), redis("HGETALL", K.mvp), redis("GET", K.result)]);
    const preds = Object.entries(toObj(p)).map(([ig, v]) => { let o = {}; try { o = JSON.parse(v); } catch (e) {} return { ig, a: o.a, b: o.b, at: o.at }; }).sort((x, y) => (y.at || 0) - (x.at || 0));
    const mvp = {}; PLAYERS.forEach(x => (mvp[x] = 0));
    Object.values(toObj(m)).forEach(x => { if (mvp[x] !== undefined) mvp[x]++; });
    res.json({ ok: true, match: m, matches: MATCHES.map(x => ({ id: x.id, label: x.label })), preds, mvp, result: r ? JSON.parse(r) : null });
  } catch (e) { res.status(500).json({ ok: false, error: String(e.message) }); }
};
