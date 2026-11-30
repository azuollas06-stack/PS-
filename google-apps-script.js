// Paris Sen Žermanai – spėjimų ir balsavimo priėmimas į Google Sheets.
// Įklijuok visą šį kodą: lentelėje Plėtiniai → Apps Script (Extensions → Apps Script).

const MATCH = "2026-12-01 11:45 PSG lyga";
const KICK = new Date("2026-12-01T11:45:00+02:00");
const PLAYERS = ["bertasius", "lekavicius", "ibatulinas", "paksas", "zabitis"];

function setup_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const first = ss.getSheets()[0];
  if (first.getName() !== "Spėjimai" && !ss.getSheetByName("Spėjimai")) first.setName("Spėjimai");
  const pred = ss.getSheetByName("Spėjimai");
  if (pred.getLastRow() === 0) pred.appendRow(["Laikas", "Instagram", "PSG", "Varžovai", "Spėjimas", "Rungtynės"]);
  pred.setFrozenRows(1);
  if (!ss.getSheetByName("Rezultatas")) {
    const r = ss.insertSheet("Rezultatas");
    r.getRange("A1:C1").setValues([["PSG", "Varžovai", "← Po rungtynių įrašyk rezultatą į 2 eilutę"]]);
    r.setFrozenRows(1);
  }
  if (!ss.getSheetByName("Laimėtojai")) {
    const w = ss.insertSheet("Laimėtojai");
    w.getRange("A1").setValue("Bandelę laimėjo:");
    w.getRange("A2").setFormula('=IF(OR(Rezultatas!A2="",Rezultatas!B2=""),"Įrašyk rezultatą lape Rezultatas",IFERROR(FILTER(Spėjimai!B2:E,Spėjimai!C2:C=Rezultatas!A2,Spėjimai!D2:D=Rezultatas!B2),"Niekas neatspėjo"))');
  }
  if (!ss.getSheetByName("MVP")) {
    const m = ss.insertSheet("MVP");
    m.appendRow(["Laikas", "Balsuotojo ID", "Žaidėjas"]);
    m.setFrozenRows(1);
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    setup_();
    const d = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (d.type === "pred") {
      if (new Date() >= KICK) return out_({ ok: false, error: "closed" });
      const ig = String(d.ig || "").toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, 30);
      const a = Math.max(0, Math.min(30, parseInt(d.a, 10) || 0));
      const b = Math.max(0, Math.min(30, parseInt(d.b, 10) || 0));
      if (!ig) return out_({ ok: false });
      const sh = ss.getSheetByName("Spėjimai");
      const rec = [new Date(), "@" + ig, a, b, a + " : " + b, MATCH];
      const vals = sh.getDataRange().getValues();
      for (let i = 1; i < vals.length; i++) {
        if (vals[i][1] === "@" + ig && vals[i][5] === MATCH) {
          sh.getRange(i + 1, 1, 1, 6).setValues([rec]);
          return out_({ ok: true, updated: true });
        }
      }
      sh.appendRow(rec);
      return out_({ ok: true });
    }
    if (d.type === "mvp") {
      const vid = String(d.vid || "").replace(/[^a-z0-9]/g, "").slice(0, 40);
      const player = String(d.player || "");
      if (!vid || PLAYERS.indexOf(player) < 0) return out_({ ok: false });
      const sh = ss.getSheetByName("MVP");
      const vals = sh.getDataRange().getValues();
      for (let i = 1; i < vals.length; i++) {
        if (vals[i][1] === vid) {
          sh.getRange(i + 1, 1, 1, 3).setValues([[new Date(), vid, player]]);
          return out_({ ok: true, updated: true });
        }
      }
      sh.appendRow([new Date(), vid, player]);
      return out_({ ok: true });
    }
    return out_({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  setup_();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const mvp = {};
  PLAYERS.forEach(p => (mvp[p] = 0));
  const mv = ss.getSheetByName("MVP").getDataRange().getValues();
  for (let i = 1; i < mv.length; i++) if (mvp[mv[i][2]] !== undefined) mvp[mv[i][2]]++;
  const r = ss.getSheetByName("Rezultatas").getRange("A2:B2").getValues()[0];
  const result = r[0] !== "" && r[1] !== "" ? { a: Number(r[0]), b: Number(r[1]) } : null;
  const preds = Math.max(0, ss.getSheetByName("Spėjimai").getLastRow() - 1);
  return out_({ mvp: mvp, result: result, preds: preds });
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
