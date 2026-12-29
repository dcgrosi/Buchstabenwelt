// audio.js — Sprachausgabe.
// Wichtig für iOS/Safari: Der allererste Ton muss DIREKT in einem Touch-Handler
// starten — nicht nach einem await/fetch. Darum die Freigabe ganz vorne.

import { zeichenInfo } from './data.js';

let freigegeben = false;
let stimme = null;
let stummeAudio = null;
const dateiCache = new Map();

export function istFreigegeben() { return freigegeben; }

/** Muss synchron aus einem echten Touch/Klick heraus aufgerufen werden. */
export function tonFreigeben() {
  if (freigegeben) return true;
  try {
    // 1) Sprachausgabe anstoßen (leerer Satz reicht als Türöffner)
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0.01;
      u.lang = 'de-DE';
      window.speechSynthesis.speak(u);
    }
    // 2) Ein stummes Audio-Element starten
    if (!stummeAudio) {
      stummeAudio = new Audio(
        'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAgD4AAAB9AAACABAAZGF0YQAAAAA='
      );
      stummeAudio.volume = 0;
    }
    const v = stummeAudio.play();
    if (v && v.catch) v.catch(() => {});
    freigegeben = true;
  } catch {
    freigegeben = false;
  }
  return freigegeben;
}

function deutscheStimme() {
  if (stimme) return stimme;
  if (!('speechSynthesis' in window)) return null;
  const alle = window.speechSynthesis.getVoices() || [];
  stimme = alle.find(s => s.lang === 'de-DE' && /female|weib|Anna|Petra|Google/i.test(s.name))
        || alle.find(s => s.lang && s.lang.startsWith('de'))
        || null;
  return stimme;
}

if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => { stimme = null; deutscheStimme(); };
}

/**
 * Text sprechen. Synchron — kein await davor einbauen!
 * @param {string} text
 * @param {{tempo?:number, hoehe?:number}} opt
 */
export function sprich(text, opt = {}) {
  if (!text) return;
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = 'de-DE';
    u.rate = opt.tempo ?? 0.9;
    u.pitch = opt.hoehe ?? 1.05;
    const s = deutscheStimme();
    if (s) u.voice = s;
    window.speechSynthesis.speak(u);
  } catch { /* still scheitern ist besser als Absturz */ }
}

export function schweigen() {
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch {}
}

/** Audiodatei, falls vorhanden — sonst still. Elemente werden vorgehalten. */
function dateiSpielen(pfad) {
  let a = dateiCache.get(pfad);
  if (!a) {
    a = new Audio(pfad);
    a.preload = 'auto';
    dateiCache.set(pfad, a);
  }
  return new Promise(auf => {
    let fertig = false;
    const raus = erfolg => { if (!fertig) { fertig = true; auf(erfolg); } };
    a.onerror = () => raus(false);
    a.onended = () => raus(true);
    try {
      a.currentTime = 0;
      const v = a.play();
      if (v && v.then) v.then(() => raus(true)).catch(() => raus(false));
      else raus(true);
    } catch { raus(false); }
  });
}

/** Laut eines Zeichens: „mmm" statt „Em". */
export function sprichLaut(zeichen) {
  const info = zeichenInfo(zeichen);
  sprich(info ? info.laut : zeichen, { tempo: 0.75 });
}

export function sprichZeichenName(zeichen) {
  sprich(zeichen, { tempo: 0.7 });
}

/** Wort langsam und deutlich. */
export function sprichWort(wort) {
  sprich(wort, { tempo: 0.7 });
}

/** Wort in Einzellauten vorlesen (für Diktat-Hilfe). */
export function sprichLautfolge(wort) {
  const laute = [...wort].map(c => {
    const i = zeichenInfo(c);
    return i ? i.laut : c;
  }).join(' … ');
  sprich(laute, { tempo: 0.6 });
}

/** Eine gespeicherte Aufnahme (Blob) abspielen. */
export function spielAufnahme(blob) {
  try {
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    a.onended = () => URL.revokeObjectURL(url);
    const v = a.play();
    if (v && v.catch) v.catch(() => URL.revokeObjectURL(url));
    return a;
  } catch { return null; }
}

export { dateiSpielen };
