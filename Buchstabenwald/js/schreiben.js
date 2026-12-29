// schreiben.js — Nachfahren mit dem Finger.
// Strich für Strich, wenn Strichdaten vorliegen; sonst Masken-Rückfall.

import { el } from './ui.js';
import { stricheVon, hatStriche, istPunkt, strichPruefen, HINWEISE } from './striche.js';

const FARBE_VORLAGE = '#E9E2D6';
const FARBE_FERTIG = '#5FC49B';
const FARBE_AKTIV = '#7ECBEF';
const FARBE_STIFT = '#253750';
const FARBE_START = '#E8566E';

/**
 * Baut ein Schreibfeld.
 * @param {string} zeichen
 * @param {{stufe?:string, beiFertig?:Function, beiHinweis?:Function, groesse?:number}} opt
 */
export function schreibFeld(zeichen, opt = {}) {
  const stufe = opt.stufe || 'normal';
  const groesse = opt.groesse || 360;
  const striche = hatStriche(zeichen) ? stricheVon(zeichen) : null;

  const huelle = el('div', { klasse: 'leinwand-huelle', stil: { height: groesse + 'px' } });
  const unten = el('canvas');
  const oben = el('canvas');
  huelle.appendChild(unten);
  huelle.appendChild(oben);

  const zustand = {
    strichIndex: 0,
    fertigeStriche: [],
    aktuell: [],
    zeichnet: false,
    fehlversuche: 0,
    abgeschlossen: false
  };

  let breite = groesse, hoehe = groesse, dpr = 1;

  function groesseSetzen() {
    const r = huelle.getBoundingClientRect();
    breite = Math.max(120, r.width || groesse);
    hoehe = Math.max(120, r.height || groesse);
    dpr = Math.min(3, window.devicePixelRatio || 1);
    for (const c of [unten, oben]) {
      c.width = Math.round(breite * dpr);
      c.height = Math.round(hoehe * dpr);
      c.style.width = breite + 'px';
      c.style.height = hoehe + 'px';
      const ctx = c.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    zeichnen();
  }

  // Normierte Koordinaten mittig als Quadrat einpassen
  function feld() {
    const seite = Math.min(breite, hoehe) * 0.78;
    return { x: (breite - seite) / 2, y: (hoehe - seite) / 2, s: seite };
  }
  function nachPixel([nx, ny]) {
    const f = feld();
    return [f.x + nx * f.s, f.y + ny * f.s];
  }
  function nachNorm(px, py) {
    const f = feld();
    return [(px - f.x) / f.s, (py - f.y) / f.s];
  }

  function pfadZeichnen(ctx, punkte, farbe, dicke, gestrichelt = false) {
    if (punkte.length < 2) return;
    ctx.save();
    ctx.strokeStyle = farbe;
    ctx.lineWidth = dicke;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (gestrichelt) ctx.setLineDash([10, 12]);
    ctx.beginPath();
    const [x0, y0] = nachPixel(punkte[0]);
    ctx.moveTo(x0, y0);
    for (let i = 1; i < punkte.length; i++) {
      const [x, y] = nachPixel(punkte[i]);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function punktZeichnen(ctx, p, farbe, r) {
    const [x, y] = nachPixel(p);
    ctx.save();
    ctx.fillStyle = farbe;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function pfeilZeichnen(ctx, punkte) {
    if (punkte.length < 2) return;
    const a = nachPixel(punkte[punkte.length - 2]);
    const b = nachPixel(punkte[punkte.length - 1]);
    const w = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const l = 16;
    ctx.save();
    ctx.fillStyle = FARBE_START;
    ctx.beginPath();
    ctx.moveTo(b[0], b[1]);
    ctx.lineTo(b[0] - l * Math.cos(w - 0.4), b[1] - l * Math.sin(w - 0.4));
    ctx.lineTo(b[0] - l * Math.cos(w + 0.4), b[1] - l * Math.sin(w + 0.4));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function vorlageZeichnen() {
    const ctx = unten.getContext('2d');
    ctx.clearRect(0, 0, breite, hoehe);
    const dicke = Math.max(14, Math.min(breite, hoehe) * 0.075);

    if (!striche) {
      // Rückfall: großes Zeichen als Umriss
      const f = feld();
      ctx.save();
      ctx.font = `800 ${f.s}px 'Baloo 2', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = FARBE_VORLAGE;
      ctx.fillText(zeichen, breite / 2, hoehe / 2);
      ctx.restore();
      return;
    }

    striche.forEach((s, i) => {
      const fertig = i < zustand.strichIndex;
      const aktiv = i === zustand.strichIndex;
      const farbe = fertig ? FARBE_FERTIG : (aktiv ? FARBE_AKTIV : FARBE_VORLAGE);
      if (istPunkt(s)) {
        punktZeichnen(ctx, s.punkt, farbe, dicke * 0.42);
      } else {
        pfadZeichnen(ctx, s, farbe, dicke);
        if (aktiv) {
          punktZeichnen(ctx, s[0], FARBE_START, dicke * 0.38);
          pfeilZeichnen(ctx, s);
        }
      }
    });

    // Nummer des aktuellen Strichs
    if (zustand.strichIndex < striche.length) {
      const s = striche[zustand.strichIndex];
      const p = istPunkt(s) ? s.punkt : s[0];
      const [x, y] = nachPixel(p);
      ctx.save();
      ctx.fillStyle = '#fff';
      ctx.font = "800 15px 'Baloo 2', system-ui, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(zustand.strichIndex + 1), x, y + 1);
      ctx.restore();
    }
  }

  function stiftZeichnen() {
    const ctx = oben.getContext('2d');
    ctx.clearRect(0, 0, breite, hoehe);
    const dicke = Math.max(8, Math.min(breite, hoehe) * 0.035);
    for (const s of zustand.fertigeStriche) pfadZeichnen(ctx, s, FARBE_FERTIG, dicke);
    if (zustand.aktuell.length === 1) punktZeichnen(ctx, zustand.aktuell[0], FARBE_STIFT, dicke * 0.6);
    pfadZeichnen(ctx, zustand.aktuell, FARBE_STIFT, dicke);
  }

  function zeichnen() { vorlageZeichnen(); stiftZeichnen(); }

  /* ---------- Eingabe ---------- */

  function position(ev) {
    const r = oben.getBoundingClientRect();
    return nachNorm(ev.clientX - r.left, ev.clientY - r.top);
  }

  function runter(ev) {
    if (zustand.abgeschlossen) return;
    ev.preventDefault();
    oben.setPointerCapture && oben.setPointerCapture(ev.pointerId);
    zustand.zeichnet = true;
    zustand.aktuell = [position(ev)];
    stiftZeichnen();
  }

  function bewegen(ev) {
    if (!zustand.zeichnet) return;
    ev.preventDefault();
    const p = position(ev);
    const letzter = zustand.aktuell[zustand.aktuell.length - 1];
    if (!letzter || Math.hypot(p[0] - letzter[0], p[1] - letzter[1]) > 0.004) {
      zustand.aktuell.push(p);
      stiftZeichnen();
    }
  }

  function hoch(ev) {
    if (!zustand.zeichnet) return;
    ev.preventDefault();
    zustand.zeichnet = false;
    auswerten();
  }

  oben.addEventListener('pointerdown', runter);
  oben.addEventListener('pointermove', bewegen);
  oben.addEventListener('pointerup', hoch);
  oben.addEventListener('pointercancel', hoch);
  oben.addEventListener('pointerleave', hoch);

  /* ---------- Auswertung ---------- */

  function auswerten() {
    if (!striche) return maskeAuswerten();

    const vorlage = striche[zustand.strichIndex];
    const ergebnis = strichPruefen(vorlage, zustand.aktuell, stufe);

    if (ergebnis.ok) {
      zustand.fertigeStriche.push(zustand.aktuell);
      zustand.aktuell = [];
      zustand.strichIndex++;
      zustand.fehlversuche = 0;
      zeichnen();
      if (zustand.strichIndex >= striche.length) {
        zustand.abgeschlossen = true;
        opt.beiFertig && opt.beiFertig({ ok: true, versuche: zustand.fehlversuche });
      } else {
        opt.beiHinweis && opt.beiHinweis({ ok: true, text: 'Weiter so!' });
      }
    } else {
      zustand.fehlversuche++;
      zustand.aktuell = [];
      zeichnen();
      const text = HINWEISE[ergebnis.grund] || 'Probier es noch einmal.';
      opt.beiHinweis && opt.beiHinweis({ ok: false, text, grund: ergebnis.grund, hilfe: zustand.fehlversuche >= 3 });
    }
  }

  /** Rückfall ohne Strichdaten: Flächendeckung über dem Zeichen prüfen. */
  function maskeAuswerten() {
    zustand.fertigeStriche.push(zustand.aktuell);
    zustand.aktuell = [];
    zeichnen();
    const werte = maskeMessen();
    if (werte.deckung >= 0.55 && werte.genauigkeit >= 0.5) {
      zustand.abgeschlossen = true;
      opt.beiFertig && opt.beiFertig({ ok: true, versuche: zustand.fehlversuche, maske: werte });
    } else {
      opt.beiHinweis && opt.beiHinweis({
        ok: false, text: 'Fahr den ganzen Buchstaben nach.', hilfe: zustand.fertigeStriche.length >= 3
      });
    }
  }

  function maskeMessen() {
    const f = feld();
    const mess = document.createElement('canvas');
    mess.width = 120; mess.height = 120;
    const m = mess.getContext('2d');
    m.fillStyle = '#000';
    m.textAlign = 'center'; m.textBaseline = 'middle';
    m.font = `800 96px 'Baloo 2', system-ui, sans-serif`;
    m.fillText(zeichen, 60, 60);
    const daten = m.getImageData(0, 0, 120, 120).data;
    const drin = (nx, ny) => {
      const x = Math.round(nx * 120), y = Math.round(ny * 120);
      if (x < 0 || y < 0 || x >= 120 || y >= 120) return false;
      return daten[(y * 120 + x) * 4 + 3] > 40;
    };
    let flaeche = 0, getroffen = 0;
    const alle = zustand.fertigeStriche.flat();
    for (let y = 0; y < 120; y++) for (let x = 0; x < 120; x++) {
      if (daten[(y * 120 + x) * 4 + 3] > 40) flaeche++;
    }
    const raster = new Set();
    for (const p of alle) raster.add(Math.round(p[0] * 40) + ':' + Math.round(p[1] * 40));
    let treffer = 0;
    for (const s of raster) {
      const [gx, gy] = s.split(':').map(Number);
      if (drin(gx / 40, gy / 40)) treffer++;
    }
    getroffen = raster.size ? treffer / raster.size : 0;
    // grobe Deckung: wie viele Vorlagenpunkte in Stiftnähe liegen
    let nah = 0, gesamt = 0;
    for (let y = 4; y < 120; y += 6) for (let x = 4; x < 120; x += 6) {
      if (daten[(y * 120 + x) * 4 + 3] <= 40) continue;
      gesamt++;
      const nx = x / 120, ny = y / 120;
      if (alle.some(p => Math.hypot(p[0] - nx, p[1] - ny) < 0.12)) nah++;
    }
    return {
      deckung: gesamt ? nah / gesamt : 0,
      genauigkeit: getroffen,
      flaeche: flaeche / (120 * 120)
    };
  }

  /* ---------- Öffentliche Steuerung ---------- */

  huelle.zuruecksetzen = () => {
    zustand.strichIndex = 0;
    zustand.fertigeStriche = [];
    zustand.aktuell = [];
    zustand.fehlversuche = 0;
    zustand.abgeschlossen = false;
    zeichnen();
  };
  huelle.aktualisieren = groesseSetzen;
  huelle.zustand = zustand;
  huelle.anzahlStriche = striche ? striche.length : 1;
  huelle.hatStrichfuehrung = !!striche;

  // Erst nach dem Einhängen messen
  requestAnimationFrame(groesseSetzen);
  window.addEventListener('resize', groesseSetzen);

  return huelle;
}
