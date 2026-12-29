// logik.js — reine Funktionen. Kein DOM, kein Speicher. Damit testbar.

import { BUCHSTABEN, VERBINDUNGEN, ALLE_ZEICHEN, passendeWoerter, belohnungFuer } from './data.js';

export const START_ANZAHL = 4;      // so viele Zeichen sind von Anfang an offen
export const MEISTER_RICHTIG = 5;   // so oft richtig für „gemeistert“
export const MEISTER_QUOTE = 0.75;  // Mindestanteil richtiger Antworten
export const FENSTER = 8;           // nur die letzten 8 Versuche zählen
export const ZYKLUS_LAENGE = 20;    // Aufgaben bis zur Belohnungspause

export function reihenfolge() {
  return ALLE_ZEICHEN.map(b => b.z);
}

/** Sorgt dafür, dass ein Profil immer eine gültige Freischaltliste hat. */
export function profilAufraeumen(profil) {
  if (!profil.zeichen) profil.zeichen = {};
  if (!Array.isArray(profil.freigeschaltet)) profil.freigeschaltet = [];
  if (profil.freigeschaltet.length === 0) {
    profil.freigeschaltet = reihenfolge().slice(0, START_ANZAHL);
  }
  if (typeof profil.sterne !== 'number') profil.sterne = 0;
  if (typeof profil.zyklus !== 'number') profil.zyklus = 0;
  if (!Array.isArray(profil.verlauf)) profil.verlauf = [];
  if (!Array.isArray(profil.eigeneWoerter)) profil.eigeneWoerter = [];
  return profil;
}

export function standZeichen(profil, z) {
  const s = profil.zeichen[z] || { richtig: 0, versuche: 0, gemeistert: false };
  if (!Array.isArray(s.letzte)) s.letzte = [];
  return s;
}

/** Quote der letzten Versuche — alte Fehler sollen nicht ewig nachhängen. */
export function frischeQuote(stand) {
  const l = Array.isArray(stand.letzte) ? stand.letzte : [];
  if (l.length === 0) return stand.versuche ? stand.richtig / stand.versuche : 0;
  return l.filter(Boolean).length / l.length;
}

export function istGemeistert(stand) {
  return stand.richtig >= MEISTER_RICHTIG &&
         stand.letzte.length >= 3 &&
         frischeQuote(stand) >= MEISTER_QUOTE;
}

export function sterneFuer(stand) {
  if (stand.richtig >= MEISTER_RICHTIG * 2) return 3;
  if (stand.richtig >= MEISTER_RICHTIG) return 2;
  if (stand.richtig >= 2) return 1;
  return 0;
}

/** Gemeisterte Zeichen — Grundlage für Diktat-Wörter. */
export function gemeisterteZeichen(profil) {
  return Object.keys(profil.zeichen).filter(z => profil.zeichen[z].gemeistert);
}

/**
 * Ergebnis einer Aufgabe verbuchen.
 * Gibt zurück, was sich geändert hat — für Rückmeldung an das Kind.
 */
export function ergebnisBuchen(profil, zeichen, richtig, art = 'erkennen') {
  profilAufraeumen(profil);
  const alt = standZeichen(profil, zeichen);
  const stand = { ...alt, letzte: [...alt.letzte] };
  stand.versuche += 1;
  if (richtig) stand.richtig += 1;
  stand.letzte.push(!!richtig);
  if (stand.letzte.length > FENSTER) stand.letzte = stand.letzte.slice(-FENSTER);

  const warGemeistert = stand.gemeistert;
  stand.gemeistert = stand.gemeistert || istGemeistert(stand);
  profil.zeichen[zeichen] = stand;

  const neuGemeistert = !warGemeistert && stand.gemeistert;
  let neueSterne = 0;
  if (richtig) neueSterne += 1;
  if (neuGemeistert) neueSterne += 3;
  profil.sterne += neueSterne;

  profil.zyklus = (profil.zyklus + 1) % ZYKLUS_LAENGE;
  profil.verlauf.push({ t: Date.now(), art, zeichen, ok: !!richtig });
  if (profil.verlauf.length > 500) profil.verlauf = profil.verlauf.slice(-500);

  const freigeschaltet = neuGemeistert ? naechstesFreischalten(profil) : null;

  return {
    neueSterne,
    neuGemeistert,
    freigeschaltet,
    zyklusVoll: profil.zyklus === 0,
    belohnung: belohnungFuer(profil.sterne)
  };
}

/** Schaltet das nächste noch gesperrte Zeichen frei. */
export function naechstesFreischalten(profil) {
  const alle = reihenfolge();
  for (const z of alle) {
    if (!profil.freigeschaltet.includes(z)) {
      profil.freigeschaltet.push(z);
      return z;
    }
  }
  return null;
}

/** Nächstes zu übendes Zeichen: erst das schwächste offene. */
export function naechstesZeichen(profil, letztes = null) {
  profilAufraeumen(profil);
  const offen = profil.freigeschaltet;
  if (offen.length === 0) return null;
  const bewertet = offen.map(z => {
    const s = standZeichen(profil, z);
    const quote = frischeQuote(s);
    // je weniger geübt und je schlechter, desto höher die Priorität
    let punkte = (1 - quote) * 10 + Math.max(0, MEISTER_RICHTIG - s.richtig);
    if (s.gemeistert) punkte -= 8;
    if (z === letztes) punkte -= 6;
    return { z, punkte };
  });
  bewertet.sort((a, b) => b.punkte - a.punkte);
  // aus den besten drei zufällig wählen, damit es nicht eintönig wird
  const topf = bewertet.slice(0, Math.min(3, bewertet.length));
  return topf[Math.floor(Math.random() * topf.length)].z;
}

/** Auswahlmöglichkeiten für eine Erkennen-Aufgabe. */
export function auswahlBauen(profil, richtigesZeichen, anzahl = 4) {
  const kandidaten = profil.freigeschaltet.filter(z => z !== richtigesZeichen);
  const gemischt = mischen(kandidaten).slice(0, Math.max(0, anzahl - 1));
  return mischen([richtigesZeichen, ...gemischt]);
}

export function mischen(liste) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Wörter, die das Kind jetzt schaffen kann. */
export function diktatWoerter(profil) {
  profilAufraeumen(profil);
  const koennen = new Set([...gemeisterteZeichen(profil), ...profil.freigeschaltet]);
  const eigene = (profil.eigeneWoerter || [])
    .filter(e => e.geprueft && [...e.wort].every(c => koennen.has(c)))
    .map(e => ({ w: e.wort, bild: '🎤', eigen: true, aufnahmeId: e.aufnahmeId }));
  const standard = passendeWoerter(profil.stufe, koennen);
  return [...eigene, ...standard];
}

/** Kurzstatistik für den Elternbereich. */
export function statistik(profil) {
  profilAufraeumen(profil);
  const zeichen = Object.entries(profil.zeichen);
  const gemeistert = zeichen.filter(([, s]) => s.gemeistert).length;
  const versuche = zeichen.reduce((n, [, s]) => n + s.versuche, 0);
  const richtig = zeichen.reduce((n, [, s]) => n + s.richtig, 0);
  const heute = new Date().setHours(0, 0, 0, 0);
  const heuteAufgaben = profil.verlauf.filter(v => v.t >= heute).length;
  const schwach = zeichen
    .filter(([, s]) => s.versuche >= 3 && frischeQuote(s) < 0.6)
    .map(([z]) => z);
  return {
    gemeistert,
    offen: profil.freigeschaltet.length,
    gesamtZeichen: ALLE_ZEICHEN.length,
    versuche,
    richtig,
    quote: versuche ? Math.round((richtig / versuche) * 100) : 0,
    sterne: profil.sterne,
    heuteAufgaben,
    schwach,
    belohnung: belohnungFuer(profil.sterne)
  };
}

export { BUCHSTABEN, VERBINDUNGEN };
