const { redis, KICK, K, body } = require("../lib/store");
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  if (Date.now() >= KICK) return res.status(403).json({ ok: false, error: "closed" });
  const d = body(req);
  const ig = String(d.ig || "").toLowerCase().replace(/^@+/, "").replace(/[^a-z0-9._]/g, "").slice(0, 30);
  const a = Math.max(0, Math.min(30, parseInt(d.a, 10) || 0));
  const b = Math.max(0, Math.min(30, parseInt(d.b, 10) || 0));
  if (!ig) return res.status(400).json({ ok: false, error: "ig" });
  try {
    await redis("HSET", K.preds, ig, JSON.stringify({ a, b, at: Date.now() }));
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ ok: false, error: String(e.message) }); }
};
