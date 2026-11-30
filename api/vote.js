const { redis, PLAYERS, K, body } = require("../lib/store");
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  const d = body(req);
  const vid = String(d.vid || "").replace(/[^a-z0-9]/g, "").slice(0, 40);
  const player = String(d.player || "");
  if (!vid || !PLAYERS.includes(player)) return res.status(400).json({ ok: false });
  try { await redis("HSET", K.mvp, vid, player); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ ok: false, error: String(e.message) }); }
};
