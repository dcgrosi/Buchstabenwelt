// striche.js — Schreibrichtung Strich für Strich.
// Koordinaten normiert 0..1 (0,0 = links oben). Reine Rechenlogik, kein DOM.

/** Bogen als Punktliste. Winkel in Grad, 0° = rechts, im Uhrzeigersinn positiv. */
function bogen(cx, cy, rx, ry, von, bis, schritte = 16) {
  const pkt = [];
  for (let i = 0; i <= schritte; i++) {
    const w = (von + (bis - von) * (i / schritte)) * Math.PI / 180;
    pkt.push([cx + Math.cos(w) * rx, cy + Math.sin(w) * ry]);
  }
  return pkt;
}

const L = (...p) => p;              // Linienzug
const P = (x, y) => ({ punkt: [x, y] }); // Tipp-Punkt

/**
 * Jede Definition: Array von Strichen.
 * Ein Strich ist entweder eine Punktliste oder { punkt: [x,y] }.
 */
export const STRICHE = {
  /* ---------- Großbuchstaben ---------- */
  'A': [ L([0.5,0.05],[0.12,0.95]), L([0.5,0.05],[0.88,0.95]), L([0.26,0.62],[0.74,0.62]) ],
  'B': [ L([0.22,0.05],[0.22,0.95]),
         bogen(0.24,0.28,0.42,0.23,-90,90),
         bogen(0.24,0.72,0.46,0.23,-90,90) ],
  'C': [ bogen(0.52, 0.5, 0.38, 0.45, 50, 310, 24) ],
  'D': [ L([0.24,0.05],[0.24,0.95]), bogen(0.26,0.5,0.5,0.45,-90,90,20) ],
  'E': [ L([0.78,0.05],[0.22,0.05]), L([0.22,0.05],[0.22,0.95]), L([0.22,0.5],[0.66,0.5]), L([0.22,0.95],[0.78,0.95]) ],
  'F': [ L([0.78,0.05],[0.22,0.05]), L([0.22,0.05],[0.22,0.95]), L([0.22,0.5],[0.66,0.5]) ],
  'G': [ bogen(0.52,0.5,0.38,0.45,50,330,24), L([0.9,0.5],[0.55,0.5]) ],
  'H': [ L([0.22,0.05],[0.22,0.95]), L([0.78,0.05],[0.78,0.95]), L([0.22,0.5],[0.78,0.5]) ],
  'I': [ L([0.5,0.05],[0.5,0.95]) ],
  'J': [ L([0.62,0.05],[0.62,0.72]), bogen(0.38,0.72,0.24,0.22,0,150,14) ],
  'K': [ L([0.24,0.05],[0.24,0.95]), L([0.8,0.05],[0.26,0.52]), L([0.28,0.5],[0.82,0.95]) ],
  'L': [ L([0.26,0.05],[0.26,0.95]), L([0.26,0.95],[0.8,0.95]) ],
  'M': [ L([0.16,0.95],[0.16,0.05]), L([0.16,0.05],[0.5,0.6]), L([0.5,0.6],[0.84,0.05]), L([0.84,0.05],[0.84,0.95]) ],
  'N': [ L([0.2,0.95],[0.2,0.05]), L([0.2,0.05],[0.8,0.95]), L([0.8,0.95],[0.8,0.05]) ],
  'O': [ bogen(0.5,0.5,0.38,0.45,-90,270,26) ],
  'P': [ L([0.24,0.05],[0.24,0.95]), bogen(0.26,0.3,0.44,0.25,-90,90,18) ],
  'Q': [ bogen(0.5,0.48,0.36,0.43,-90,270,26), L([0.6,0.68],[0.88,0.98]) ],
  'R': [ L([0.24,0.05],[0.24,0.95]), bogen(0.26,0.3,0.44,0.25,-90,90,18), L([0.3,0.55],[0.82,0.95]) ],
  'S': [ bogen(0.5,0.27,0.3,0.22,20,-200,18).concat(bogen(0.5,0.72,0.3,0.23,160,-20,18)) ],
  'T': [ L([0.14,0.06],[0.86,0.06]), L([0.5,0.06],[0.5,0.95]) ],
  'U': [ L([0.2,0.05],[0.2,0.62]), bogen(0.5,0.62,0.3,0.33,180,360,16), L([0.8,0.62],[0.8,0.05]) ],
  'V': [ L([0.14,0.05],[0.5,0.95]), L([0.5,0.95],[0.86,0.05]) ],
  'W': [ L([0.08,0.05],[0.28,0.95]), L([0.28,0.95],[0.5,0.32]), L([0.5,0.32],[0.72,0.95]), L([0.72,0.95],[0.92,0.05]) ],
  'X': [ L([0.16,0.05],[0.84,0.95]), L([0.84,0.05],[0.16,0.95]) ],
  'Y': [ L([0.16,0.05],[0.5,0.5]), L([0.84,0.05],[0.5,0.5]), L([0.5,0.5],[0.5,0.95]) ],
  'Z': [ L([0.16,0.06],[0.84,0.06]), L([0.84,0.06],[0.16,0.94]), L([0.16,0.94],[0.84,0.94]) ],

  /* ---------- Umlaute (Grundform + zwei Punkte) ---------- */
  'Ä': [ L([0.5,0.22],[0.14,0.95]), L([0.5,0.22],[0.86,0.95]), L([0.28,0.7],[0.72,0.7]), P(0.36,0.08), P(0.64,0.08) ],
  'Ö': [ bogen(0.5,0.58,0.34,0.36,-90,270,26), P(0.36,0.08), P(0.64,0.08) ],
  'Ü': [ L([0.2,0.22],[0.2,0.66]), bogen(0.5,0.66,0.3,0.29,180,360,16), L([0.8,0.66],[0.8,0.22]), P(0.36,0.08), P(0.64,0.08) ],
  'ß': [ L([0.26,0.95],[0.26,0.22]),
         bogen(0.26,0.24,0.28,0.19,180,20,14),
         bogen(0.48,0.5,0.2,0.16,-140,80,14),
         bogen(0.5,0.76,0.24,0.18,-90,120,14) ],

  /* ---------- Ziffern ---------- */
  '0': [ bogen(0.5,0.5,0.32,0.45,-90,270,24) ],
  '1': [ L([0.32,0.24],[0.52,0.06]), L([0.52,0.06],[0.52,0.95]) ],
  '2': [ bogen(0.5,0.28,0.28,0.22,-170,40,16), L([0.72,0.42],[0.24,0.94]), L([0.24,0.94],[0.78,0.94]) ],
  '3': [ bogen(0.5,0.28,0.26,0.22,-180,70,16), bogen(0.5,0.72,0.28,0.23,-110,160,16) ],
  '4': [ L([0.66,0.06],[0.18,0.68]), L([0.18,0.68],[0.84,0.68]), L([0.66,0.3],[0.66,0.95]) ],
  '5': [ L([0.74,0.07],[0.3,0.07]), L([0.3,0.07],[0.28,0.45]), bogen(0.5,0.66,0.3,0.29,-110,140,18) ],
  '6': [ bogen(0.56,0.3,0.28,0.25,-60,-200,14), L([0.28,0.42],[0.24,0.68]), bogen(0.5,0.7,0.26,0.25,180,-180,20) ],
  '7': [ L([0.18,0.07],[0.82,0.07]), L([0.82,0.07],[0.4,0.95]) ],
  '8': [ bogen(0.5,0.28,0.24,0.22,-90,270,20), bogen(0.5,0.73,0.28,0.23,-90,270,20) ],
  '9': [ bogen(0.5,0.3,0.26,0.25,-90,270,20), L([0.76,0.3],[0.68,0.95]) ]
};

/** Kleinbuchstaben — abgeleitet, wo sinnvoll eigene Form. */
Object.assign(STRICHE, {
  'a': [ bogen(0.52,0.62,0.26,0.28,-40,300,22), L([0.78,0.36],[0.78,0.95]) ],
  'b': [ L([0.24,0.05],[0.24,0.95]), bogen(0.26,0.62,0.42,0.30,-90,90,20) ],
  'c': [ bogen(0.54,0.62,0.28,0.3,50,310,20) ],
  'd': [ bogen(0.5,0.62,0.26,0.29,-40,300,22), L([0.76,0.05],[0.76,0.95]) ],
  'e': [ L([0.24,0.62],[0.78,0.62]), bogen(0.52,0.62,0.28,0.3,0,300,22) ],
  'f': [ bogen(0.62,0.24,0.24,0.2,0,-190,14), L([0.38,0.24],[0.38,0.95]), L([0.2,0.5],[0.62,0.5]) ],
  'g': [ bogen(0.5,0.58,0.26,0.26,-40,300,22), L([0.76,0.34],[0.76,0.86]), bogen(0.52,0.86,0.24,0.16,0,140,12) ],
  'h': [ L([0.24,0.05],[0.24,0.95]), bogen(0.5,0.6,0.26,0.24,180,360,14), L([0.76,0.6],[0.76,0.95]) ],
  'i': [ L([0.5,0.36],[0.5,0.95]), P(0.5,0.14) ],
  'j': [ L([0.6,0.36],[0.6,0.84]), bogen(0.42,0.84,0.18,0.14,0,150,12), P(0.6,0.14) ],
  'k': [ L([0.26,0.05],[0.26,0.95]), L([0.76,0.4],[0.28,0.72]), L([0.34,0.66],[0.78,0.95]) ],
  'l': [ L([0.5,0.05],[0.5,0.95]) ],
  'm': [ L([0.2,0.36],[0.2,0.95]), bogen(0.35,0.58,0.15,0.22,180,360,12), L([0.5,0.58],[0.5,0.95]),
         bogen(0.65,0.58,0.15,0.22,180,360,12), L([0.8,0.58],[0.8,0.95]) ],
  'n': [ L([0.24,0.36],[0.24,0.95]), bogen(0.5,0.58,0.26,0.22,180,360,14), L([0.76,0.58],[0.76,0.95]) ],
  'o': [ bogen(0.5,0.62,0.28,0.31,-90,270,22) ],
  'p': [ L([0.24,0.36],[0.24,1.0]), bogen(0.26,0.62,0.42,0.26,-90,90,20) ],
  'q': [ bogen(0.5,0.62,0.26,0.26,-40,300,22), L([0.76,0.38],[0.76,1.0]) ],
  'r': [ L([0.3,0.36],[0.3,0.95]), bogen(0.5,0.56,0.2,0.2,180,300,12) ],
  's': [ bogen(0.5,0.5,0.22,0.16,20,-200,14).concat(bogen(0.5,0.78,0.22,0.16,160,-20,14)) ],
  't': [ L([0.46,0.12],[0.46,0.86]), bogen(0.58,0.86,0.14,0.1,180,90,8), L([0.24,0.36],[0.68,0.36]) ],
  'u': [ L([0.24,0.36],[0.24,0.72]), bogen(0.5,0.72,0.26,0.22,180,360,14), L([0.76,0.36],[0.76,0.95]) ],
  'v': [ L([0.2,0.36],[0.5,0.95]), L([0.5,0.95],[0.8,0.36]) ],
  'w': [ L([0.12,0.36],[0.3,0.95]), L([0.3,0.95],[0.5,0.5]), L([0.5,0.5],[0.7,0.95]), L([0.7,0.95],[0.88,0.36]) ],
  'x': [ L([0.22,0.36],[0.78,0.95]), L([0.78,0.36],[0.22,0.95]) ],
  'y': [ L([0.22,0.36],[0.5,0.9]), L([0.8,0.36],[0.42,1.0]) ],
  'z': [ L([0.22,0.38],[0.78,0.38]), L([0.78,0.38],[0.22,0.94]), L([0.22,0.94],[0.78,0.94]) ],
  'ä': [ bogen(0.52,0.66,0.24,0.24,-40,300,22), L([0.76,0.44],[0.76,0.95]), P(0.38,0.14), P(0.66,0.14) ],
  'ö': [ bogen(0.5,0.68,0.26,0.26,-90,270,22), P(0.36,0.16), P(0.64,0.16) ],
  'ü': [ L([0.24,0.44],[0.24,0.74]), bogen(0.5,0.74,0.26,0.2,180,360,14), L([0.76,0.44],[0.76,0.95]), P(0.36,0.16), P(0.64,0.16) ]
});

/* ---------- Schwierigkeitsstufen ---------- */
export const STUFEN_TOLERANZ = {
  locker: { abstand: 0.20, deckung: 0.55, richtung: 0.35, ende: 0.28 },
  normal: { abstand: 0.14, deckung: 0.70, richtung: 0.55, ende: 0.20 },
  streng: { abstand: 0.09, deckung: 0.82, richtung: 0.72, ende: 0.14 }
};

export function hatStriche(zeichen) {
  return Array.isArray(STRICHE[zeichen]) && STRICHE[zeichen].length > 0;
}

export function stricheVon(zeichen) {
  return STRICHE[zeichen] || null;
}

export function istPunkt(strich) {
  return !!(strich && strich.punkt);
}

/* ---------- Geometrie ---------- */

function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

export function laenge(punkte) {
  let s = 0;
  for (let i = 1; i < punkte.length; i++) s += dist(punkte[i - 1], punkte[i]);
  return s;
}

function abstandZuStrecke(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return dist(p, a);
  let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

export function abstandZuPfad(p, pfad) {
  let min = Infinity;
  for (let i = 1; i < pfad.length; i++) {
    const d = abstandZuStrecke(p, pfad[i - 1], pfad[i]);
    if (d < min) min = d;
  }
  if (pfad.length === 1) min = dist(p, pfad[0]);
  return min;
}

/** Mittelpunkt der ersten/letzten Punkte — dämpft Finger-Zittern. */
function mittel(punkte, von, anzahl) {
  const teil = von === 'start'
    ? punkte.slice(0, Math.min(anzahl, punkte.length))
    : punkte.slice(-Math.min(anzahl, punkte.length));
  const sx = teil.reduce((s, p) => s + p[0], 0) / teil.length;
  const sy = teil.reduce((s, p) => s + p[1], 0) / teil.length;
  return [sx, sy];
}

/** Anteil der Vorlage, der vom Kind abgedeckt wurde. */
export function deckung(vorlage, gezeichnet, toleranz) {
  if (gezeichnet.length === 0) return 0;
  let getroffen = 0;
  for (const p of vorlage) {
    if (abstandZuPfad(p, gezeichnet) <= toleranz) getroffen++;
  }
  return getroffen / vorlage.length;
}

/** Anteil der gezeichneten Punkte, die nah an der Vorlage liegen. */
export function genauigkeit(vorlage, gezeichnet, toleranz) {
  if (gezeichnet.length === 0) return 0;
  let gut = 0;
  for (const p of gezeichnet) {
    if (abstandZuPfad(p, vorlage) <= toleranz) gut++;
  }
  return gut / gezeichnet.length;
}

/**
 * Richtungsübereinstimmung: +1 = gleiche Richtung, -1 = rückwärts.
 * Vergleicht den Fortschritt entlang der Vorlage.
 */
export function richtung(vorlage, gezeichnet) {
  if (gezeichnet.length < 2 || vorlage.length < 2) return 0;
  // Für jeden gezeichneten Punkt den nächsten Vorlagen-Index suchen und
  // prüfen, ob die Indizes steigen (vorwärts) oder fallen (rückwärts).
  // Das funktioniert auch bei geschlossenen Formen wie O, wo Anfang = Ende.
  const idx = [];
  for (const p of gezeichnet) {
    let best = 0, bestD = Infinity;
    for (let i = 0; i < vorlage.length; i++) {
      const d = (p[0] - vorlage[i][0]) ** 2 + (p[1] - vorlage[i][1]) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
    idx.push(best);
  }
  let vor = 0, zurueck = 0;
  for (let i = 1; i < idx.length; i++) {
    const d = idx[i] - idx[i - 1];
    // Sprung über den Anfangspunkt hinweg (geschlossene Form) nicht werten
    if (Math.abs(d) > vorlage.length / 2) continue;
    if (d > 0) vor += d; else if (d < 0) zurueck += -d;
  }
  const summe = vor + zurueck;
  if (summe === 0) return 0;
  return (vor - zurueck) / summe; // -1 .. 1
}

/**
 * Einen einzelnen Strich bewerten.
 * @returns {{ok:boolean, grund:string, werte:object}}
 */
export function strichPruefen(vorlage, gezeichnet, stufe = 'normal') {
  const t = STUFEN_TOLERANZ[stufe] || STUFEN_TOLERANZ.normal;

  // Tipp-Punkt
  if (istPunkt(vorlage)) {
    if (gezeichnet.length === 0) return { ok: false, grund: 'leer', werte: {} };
    const p = mittel(gezeichnet, 'start', gezeichnet.length);
    const d = dist(p, vorlage.punkt);
    return { ok: d <= t.abstand * 1.6, grund: d <= t.abstand * 1.6 ? '' : 'punkt', werte: { d } };
  }

  if (gezeichnet.length < 2) return { ok: false, grund: 'zukurz', werte: {} };

  const sollLaenge = laenge(vorlage);
  const istLaenge = laenge(gezeichnet);
  if (istLaenge < sollLaenge * 0.35) return { ok: false, grund: 'zukurz', werte: { istLaenge, sollLaenge } };

  const r = richtung(vorlage, gezeichnet);
  if (r < 0) return { ok: false, grund: 'rueckwaerts', werte: { richtung: r } };

  // Endpunkt-Toleranz mit der Strichlänge skalieren
  const endeTol = Math.max(t.ende, t.ende * sollLaenge * 1.2);
  const dStart = dist(mittel(gezeichnet, 'start', 3), vorlage[0]);
  const dEnde = dist(mittel(gezeichnet, 'ende', 3), vorlage[vorlage.length - 1]);
  if (dStart > endeTol) return { ok: false, grund: 'start', werte: { dStart, endeTol } };
  if (dEnde > endeTol) return { ok: false, grund: 'ende', werte: { dEnde, endeTol } };

  const deck = deckung(vorlage, gezeichnet, t.abstand);
  if (deck < t.deckung) return { ok: false, grund: 'deckung', werte: { deck } };

  const gen = genauigkeit(vorlage, gezeichnet, t.abstand * 1.3);
  if (gen < t.deckung - 0.1) return { ok: false, grund: 'genauigkeit', werte: { gen } };

  if (r < t.richtung - 0.5) return { ok: false, grund: 'richtung', werte: { richtung: r } };

  return { ok: true, grund: '', werte: { deck, gen, richtung: r, dStart, dEnde } };
}

export const HINWEISE = {
  zukurz: 'Fahr den ganzen Strich nach.',
  rueckwaerts: 'Fang oben am Punkt an.',
  start: 'Starte genau beim Punkt.',
  ende: 'Fahr bis zum Ende.',
  deckung: 'Bleib auf der Linie.',
  genauigkeit: 'Fahr ruhig auf der Linie entlang.',
  richtung: 'Fahr in Pfeilrichtung.',
  punkt: 'Tippe auf den Punkt.',
  leer: 'Tippe auf den Punkt.'
};
