// aufnahme.js — Mikrofon. Aufnahme läuft immer, Spracherkennung nur als
// Schreibvorschlag für die Eltern (und nur mit Internet).

let strom = null;
let rekorder = null;
let stuecke = [];

export function aufnahmeMoeglich() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
}

export function erkennungMoeglich() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition) && navigator.onLine;
}

function typWaehlen() {
  const kandidaten = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  for (const t of kandidaten) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t;
  }
  return '';
}

export async function starten() {
  if (!aufnahmeMoeglich()) throw new Error('Mikrofon nicht verfügbar');
  if (!strom) strom = await navigator.mediaDevices.getUserMedia({ audio: true });
  stuecke = [];
  const typ = typWaehlen();
  rekorder = new MediaRecorder(strom, typ ? { mimeType: typ } : undefined);
  rekorder.ondataavailable = e => { if (e.data && e.data.size) stuecke.push(e.data); };
  rekorder.start();
  return true;
}

export function laeuft() {
  return !!rekorder && rekorder.state === 'recording';
}

export function stoppen() {
  return new Promise(auf => {
    if (!rekorder || rekorder.state === 'inactive') return auf(null);
    rekorder.onstop = () => {
      const blob = new Blob(stuecke, { type: rekorder.mimeType || 'audio/webm' });
      stuecke = [];
      auf(blob.size ? blob : null);
    };
    try { rekorder.stop(); } catch { auf(null); }
  });
}

export function freigeben() {
  try { strom && strom.getTracks().forEach(t => t.stop()); } catch {}
  strom = null;
  rekorder = null;
}

/**
 * Spracherkennung als Schreibvorschlag. Scheitert leise.
 * @returns {Promise<string|null>}
 */
export function erkennen(zeitlimit = 6000) {
  return new Promise(auf => {
    if (!erkennungMoeglich()) return auf(null);
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    let fertig = false;
    const raus = wert => { if (!fertig) { fertig = true; auf(wert); } };
    try {
      const r = new SR();
      r.lang = 'de-DE';
      r.interimResults = false;
      r.maxAlternatives = 1;
      r.onresult = e => {
        const text = e.results && e.results[0] && e.results[0][0] ? e.results[0][0].transcript : '';
        raus(text ? text.trim() : null);
      };
      r.onerror = () => raus(null);
      r.onend = () => raus(null);
      r.start();
      setTimeout(() => { try { r.stop(); } catch {} raus(null); }, zeitlimit);
    } catch { raus(null); }
  });
}

/** Vorschlag in ein app-taugliches Wort umformen. */
export function wortSaeubern(text) {
  if (!text) return '';
  return text
    .toUpperCase()
    .replace(/[^A-ZÄÖÜSS]/g, '')
    .slice(0, 12);
}
