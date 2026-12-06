/**
 * Gimnasio sin señal: puente entre la app "Gimnasio" del teléfono y Salud.
 * Va en el mismo proyecto de Apps Script de la planilla "Reloj Lukitas", como archivo nuevo.
 *
 * - Pestaña "Offline": en A1 Salud deja la rutina del mes y las últimas cargas.
 * - Pestaña "Sesiones offline": la app del teléfono deja lo que anotó (id, ts, json) y Salud lo lee.
 *
 * Una sola vez: ejecutar prepararOffline() y copiar la clave que aparece en el registro.
 */
const OFF_DATA = 'Offline';
const OFF_TAB = 'Sesiones offline';

function prepararOffline() {
  const ss = SpreadsheetApp.getActive();
  if (!ss.getSheetByName(OFF_DATA)) ss.insertSheet(OFF_DATA);
  let s = ss.getSheetByName(OFF_TAB);
  if (!s) {
    s = ss.insertSheet(OFF_TAB);
    s.getRange('A:C').setNumberFormat('@');
    s.getRange(1, 1, 1, 3).setValues([['id', 'ts', 'json']]);
  }
  const p = PropertiesService.getScriptProperties();
  let t = p.getProperty('OFF_TOKEN');
  if (!t) {
    t = Utilities.getUuid().replace(/-/g, '');
    p.setProperty('OFF_TOKEN', t);
  }
  Logger.log('Clave: ' + t);
}


const PROFE_ID = '1y9ghY6t-fpvEVfcvJc3DPZotpb05QeOveXqio0zeNQQ';

// Rutina directo de la planilla del profe (solo lectura): hoja del mes actual y del siguiente.
function profe_() {
  const c = CacheService.getScriptCache();
  const h = c.get('profe');
  if (h) return JSON.parse(h);
  const tz = 'America/Argentina/Buenos_Aires';
  const now = new Date();
  const ss = SpreadsheetApp.openById(PROFE_ID);
  const out = [];
  for (let k = 0; k < 2; k++) {
    const d = new Date(now.getFullYear(), now.getMonth() + k, 1);
    const n = 12 + (d.getFullYear() - 2026) * 12 + (d.getMonth() + 1 - 10);
    const sh = ss.getSheetByName('Hoja ' + n);
    if (!sh) continue;
    const rows = sh.getRange('A1:F150').getDisplayValues().filter(r => r.join('') !== '');
    out.push({ ym: Utilities.formatDate(d, tz, 'yyyy-MM'), rows: rows });
  }
  try { c.put('profe', JSON.stringify(out), 600); } catch (e) {}
  return out;
}

// Ejecutar una vez para dar el permiso de leer la planilla del profe.
function permisoProfe() {
  Logger.log('Hojas del profe leídas: ' + profe_().map(x => x.ym).join(', '));
}

function offOk_(t) {
  const k = PropertiesService.getScriptProperties().getProperty('OFF_TOKEN');
  return !!k && t === k;
}

function offOut_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  if (!offOk_(e && e.parameter && e.parameter.t)) return offOut_({ error: 'clave' });
  const ss = SpreadsheetApp.getActive();
  let data = null;
  const d = ss.getSheetByName(OFF_DATA);
  if (d) {
    const txt = d.getRange(1, 1, 1, 10).getDisplayValues()[0].join('');
    try { data = JSON.parse(txt || 'null'); } catch (x) { data = null; }
  }
  const s = ss.getSheetByName(OFF_TAB);
  const n = s ? s.getLastRow() : 0;
  const v = n > 1 ? s.getRange(2, 1, n - 1, 2).getDisplayValues() : [];
  let profe = null;
  try { profe = profe_(); } catch (x) { profe = null; }
  return offOut_({ data: data, recibidas: v.map(r => r[0] + '|' + r[1]), profe: profe });
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return offOut_({ error: 'json' }); }
  if (!offOk_(b.t)) return offOut_({ error: 'clave' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const s = SpreadsheetApp.getActive().getSheetByName(OFF_TAB);
    const n = s.getLastRow();
    const ids = n > 1 ? s.getRange(2, 1, n - 1, 1).getDisplayValues().map(r => r[0]) : [];
    (b.items || []).forEach(it => {
      const row = [String(it.id), String(Number(it.ts) || 0), String(it.json)];
      const i = ids.indexOf(row[0]);
      if (i >= 0) s.getRange(i + 2, 1, 1, 3).setValues([row]);
      else { s.getRange(s.getLastRow() + 1, 1, 1, 3).setNumberFormat('@').setValues([row]); ids.push(row[0]); }
    });
  } finally {
    lock.releaseLock();
  }
  return offOut_({ ok: true });
}
