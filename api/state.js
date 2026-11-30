const { redis, PLAYERS, K, toObj } = require("../lib/store");
module.exports = async (req, res) => {
  try {
    const [mvpRaw, resRaw, n] = await Promise.all([redis("HGETALL", K.mvp), redis("GET", K.result), redis("HLEN", K.preds)]);
    const mvp = {}; PLAYERS.forEach(p => (mvp[p] = 0));
    Object.values(toObj(mvpRaw)).forEach(p => { if (mvp[p] !== undefined) mvp[p]++; });
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true, mvp, result: resRaw ? JSON.parse(resRaw) : null, preds: n || 0 });
  } catch (e) { res.status(500).json({ ok: false, error: String(e.message) }); }
};
