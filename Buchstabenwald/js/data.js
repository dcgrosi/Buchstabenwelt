// data.js — Buchstaben, Lautverbindungen, Wörter.
// Alles rein statisch, keine Abhängigkeiten.

/** Reihenfolge nach Häufigkeit/Einfachheit, nicht alphabetisch. */
export const BUCHSTABEN = [
  { z: 'M', laut: 'mmm', bild: '🌙', wort: 'MOND' },
  { z: 'A', laut: 'ah',  bild: '🐒', wort: 'AFFE' },
  { z: 'L', laut: 'lll', bild: '🦁', wort: 'LOEWE' },
  { z: 'O', laut: 'oh',  bild: '👂', wort: 'OHR' },
  { z: 'E', laut: 'eh',  bild: '🐘', wort: 'ELEFANT' },
  { z: 'S', laut: 'sss', bild: '☀️', wort: 'SONNE' },
  { z: 'I', laut: 'ih',  bild: '🦔', wort: 'IGEL' },
  { z: 'N', laut: 'nnn', bild: '🐴', wort: 'NASE' },
  { z: 'R', laut: 'rrr', bild: '🚴', wort: 'RAD' },
  { z: 'U', laut: 'uh',  bild: '🦉', wort: 'UHU' },
  { z: 'T', laut: 't',   bild: '🍵', wort: 'TEE' },
  { z: 'D', laut: 'd',   bild: '🏠', wort: 'DACH' },
  { z: 'H', laut: 'h',   bild: '🏡', wort: 'HAUS' },
  { z: 'B', laut: 'b',   bild: '🍌', wort: 'BANANE' },
  { z: 'F', laut: 'fff', bild: '🐟', wort: 'FISCH' },
  { z: 'G', laut: 'g',   bild: '🍴', wort: 'GABEL' },
  { z: 'K', laut: 'k',   bild: '🐮', wort: 'KUH' },
  { z: 'W', laut: 'www', bild: '💧', wort: 'WASSER' },
  { z: 'P', laut: 'p',   bild: '🐧', wort: 'PINGUIN' },
  { z: 'Z', laut: 'z',   bild: '🦓', wort: 'ZEBRA' },
  { z: 'Ä', laut: 'äh',  bild: '🍏', wort: 'AEPFEL' },
  { z: 'Ö', laut: 'öh',  bild: '🛢️', wort: 'OEL' },
  { z: 'Ü', laut: 'üh',  bild: '🔑', wort: 'UEBEN' },
  { z: 'J', laut: 'j',   bild: '🎽', wort: 'JACKE' },
  { z: 'V', laut: 'f',   bild: '🐦', wort: 'VOGEL' },
  { z: 'C', laut: 'zeh', bild: '💻', wort: 'COMPUTER' },
  { z: 'X', laut: 'ks',  bild: '🎼', wort: 'XYLOFON' },
  { z: 'Y', laut: 'üpsilon', bild: '🧘', wort: 'YOGA' },
  { z: 'Q', laut: 'kw',  bild: '🐸', wort: 'QUAKEN' },
  { z: 'ß', laut: 'sss', bild: '🦶', wort: 'FUSS' }
];

/** Lautverbindungen — werden nach den Grundbuchstaben freigeschaltet. */
export const VERBINDUNGEN = [
  { z: 'EI',  laut: 'ei',  bild: '🥚', wort: 'EI' },
  { z: 'AU',  laut: 'au',  bild: '👁️', wort: 'AUGE' },
  { z: 'EU',  laut: 'eu',  bild: '🔥', wort: 'FEUER' },
  { z: 'CH',  laut: 'ch',  bild: '📖', wort: 'BUCH' },
  { z: 'SCH', laut: 'sch', bild: '👟', wort: 'SCHUH' },
  { z: 'IE',  laut: 'ieh', bild: '🐄', wort: 'KUH' },
  { z: 'ST',  laut: 'scht',bild: '⭐', wort: 'STERN' },
  { z: 'SP',  laut: 'schp',bild: '🎲', wort: 'SPIEL' },
  { z: 'PF',  laut: 'pf',  bild: '🐴', wort: 'PFERD' },
  { z: 'NG',  laut: 'ng',  bild: '💍', wort: 'RING' },
  { z: 'ÄU',  laut: 'eu',  bild: '🏠', wort: 'HAEUSER' }
];

/** Alle Zeichen als flache Liste in Lernreihenfolge. */
export const ALLE_ZEICHEN = [...BUCHSTABEN, ...VERBINDUNGEN];

export function zeichenInfo(z) {
  return ALLE_ZEICHEN.find(b => b.z === z) || null;
}

/** Wörter in drei Stufen. Nur Großbuchstaben, keine Umlaut-Umschreibung nötig. */
export const WOERTER = {
  vorschule: [
    { w: 'OMA', bild: '👵' }, { w: 'OPA', bild: '👴' },
    { w: 'MAMA', bild: '👩' }, { w: 'PAPA', bild: '👨' },
    { w: 'AUTO', bild: '🚗' }, { w: 'BALL', bild: '⚽' },
    { w: 'HUND', bild: '🐕' }, { w: 'KATZE', bild: '🐈' },
    { w: 'MOND', bild: '🌙' }, { w: 'SONNE', bild: '☀️' },
    { w: 'BAUM', bild: '🌳' }, { w: 'HAUS', bild: '🏠' },
    { w: 'MAUS', bild: '🐁' }, { w: 'EI', bild: '🥚' },
    { w: 'OHR', bild: '👂' }, { w: 'NASE', bild: '👃' },
    { w: 'AUGE', bild: '👁️' }, { w: 'HAND', bild: '✋' },
    { w: 'BUS', bild: '🚌' }, { w: 'KUH', bild: '🐄' },
    { w: 'IGEL', bild: '🦔' }, { w: 'ROSE', bild: '🌹' },
    { w: 'BETT', bild: '🛏️' }, { w: 'TASSE', bild: '☕' }
  ],
  klasse12: [
    { w: 'BLUME', bild: '🌸' }, { w: 'SCHUH', bild: '👟' },
    { w: 'FISCH', bild: '🐟' }, { w: 'VOGEL', bild: '🐦' },
    { w: 'PFERD', bild: '🐴' }, { w: 'BANANE', bild: '🍌' },
    { w: 'ZEBRA', bild: '🦓' }, { w: 'GABEL', bild: '🍴' },
    { w: 'STERN', bild: '⭐' }, { w: 'FEUER', bild: '🔥' },
    { w: 'WOLKE', bild: '☁️' }, { w: 'JACKE', bild: '🧥' },
    { w: 'BROT', bild: '🍞' }, { w: 'APFEL', bild: '🍎' },
    { w: 'KERZE', bild: '🕯️' }, { w: 'SCHERE', bild: '✂️' },
    { w: 'LOEFFEL', bild: '🥄' }, { w: 'FENSTER', bild: '🪟' },
    { w: 'GARTEN', bild: '🌷' }, { w: 'RING', bild: '💍' }
  ],
  klasse34: [
    { w: 'ELEFANT', bild: '🐘' }, { w: 'SCHMETTERLING', bild: '🦋' },
    { w: 'COMPUTER', bild: '💻' }, { w: 'PINGUIN', bild: '🐧' },
    { w: 'FAHRRAD', bild: '🚲' }, { w: 'GEBURTSTAG', bild: '🎂' },
    { w: 'REGENBOGEN', bild: '🌈' }, { w: 'FLUGZEUG', bild: '✈️' },
    { w: 'KROKODIL', bild: '🐊' }, { w: 'SCHILDKROETE', bild: '🐢' },
    { w: 'TASCHENLAMPE', bild: '🔦' }, { w: 'FEUERWEHR', bild: '🚒' },
    { w: 'MARIENKAEFER', bild: '🐞' }, { w: 'WASSERMELONE', bild: '🍉' }
  ]
};

export const STUFEN = [
  { id: 'vorschule', name: 'Vorschule', bild: '🌱' },
  { id: 'klasse12',  name: 'Klasse 1–2', bild: '🌿' },
  { id: 'klasse34',  name: 'Klasse 3–4', bild: '🌳' }
];

/** Wörter, die aus bereits gemeisterten Zeichen bestehen. */
export function passendeWoerter(stufe, koennenZeichen) {
  const menge = new Set(koennenZeichen);
  const liste = WOERTER[stufe] || WOERTER.vorschule;
  return liste.filter(e => [...e.w].every(c => menge.has(c)));
}

export const PROFILBILDER = ['🦊', '🐻', '🐼', '🐰', '🦉', '🐸', '🐢', '🦄', '🐝', '🐙', '🦕', '🐧'];

export const BELOHNUNGEN = [
  { ab: 0,   bild: '🌱', name: 'Samenkorn' },
  { ab: 10,  bild: '🌿', name: 'Spross' },
  { ab: 25,  bild: '🌷', name: 'Blume' },
  { ab: 50,  bild: '🌳', name: 'Baum' },
  { ab: 90,  bild: '🏡', name: 'Waldhaus' },
  { ab: 140, bild: '🦌', name: 'Waldtier' },
  { ab: 200, bild: '🏰', name: 'Waldschloss' },
  { ab: 300, bild: '🌈', name: 'Regenbogen' }
];

export function belohnungFuer(sterne) {
  let treffer = BELOHNUNGEN[0];
  for (const b of BELOHNUNGEN) if (sterne >= b.ab) treffer = b;
  return treffer;
}
