// db.js — Speicherung in IndexedDB. Alle Anfragen werden sauber aufgelöst,
// nie ein rohes IDBRequest zurückgeben (das schlägt sonst still fehl).

const NAME = 'buchstabenwald';
const VERSION = 3;
const STORES = ['profile', 'aufnahmen', 'einstellungen'];

let dbPromise = null;

function oeffnen() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((auf, ab) => {
    const anfrage = indexedDB.open(NAME, VERSION);
    anfrage.onupgradeneeded = () => {
      const db = anfrage.result;
      if (!db.objectStoreNames.contains('profile')) {
        db.createObjectStore('profile', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('aufnahmen')) {
        const s = db.createObjectStore('aufnahmen', { keyPath: 'id' });
        s.createIndex('profil', 'profilId', { unique: false });
      }
      if (!db.objectStoreNames.contains('einstellungen')) {
        db.createObjectStore('einstellungen', { keyPath: 'schluessel' });
      }
    };
    anfrage.onsuccess = () => auf(anfrage.result);
    anfrage.onerror = () => ab(anfrage.error);
    anfrage.onblocked = () => ab(new Error('Datenbank blockiert'));
  });
  return dbPromise;
}

function alsPromise(anfrage) {
  return new Promise((auf, ab) => {
    anfrage.onsuccess = () => auf(anfrage.result);
    anfrage.onerror = () => ab(anfrage.error);
  });
}

async function tx(store, modus, arbeit) {
  const db = await oeffnen();
  const t = db.transaction(store, modus);
  const ergebnis = await arbeit(t.objectStore(store));
  await new Promise((auf, ab) => {
    t.oncomplete = () => auf();
    t.onerror = () => ab(t.error);
    t.onabort = () => ab(t.error || new Error('Transaktion abgebrochen'));
  });
  return ergebnis;
}

export async function holeAlle(store) {
  return tx(store, 'readonly', s => alsPromise(s.getAll()));
}

export async function hole(store, schluessel) {
  return tx(store, 'readonly', s => alsPromise(s.get(schluessel)));
}

export async function setze(store, wert) {
  return tx(store, 'readwrite', s => alsPromise(s.put(wert)));
}

export async function loesche(store, schluessel) {
  return tx(store, 'readwrite', s => alsPromise(s.delete(schluessel)));
}

/* ---------- Profile ---------- */

export async function profileLaden() {
  const liste = await holeAlle('profile');
  return liste.sort((a, b) => (a.erstellt || 0) - (b.erstellt || 0));
}

export async function profilSpeichern(profil) {
  profil.geaendert = Date.now();
  await setze('profile', profil);
  return profil;
}

export async function profilLoeschen(id) {
  await loesche('profile', id);
  const alle = await holeAlle('aufnahmen');
  for (const a of alle) if (a.profilId === id) await loesche('aufnahmen', a.id);
}

export function neuesProfil(name, bild) {
  return {
    id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name,
    bild: bild || '🦊',
    foto: null,
    erstellt: Date.now(),
    geaendert: Date.now(),
    stufe: 'vorschule',
    schwierigkeit: 'normal',
    sterne: 0,
    zyklus: 0,
    zeichen: {},          // { 'M': { richtig: 3, versuche: 4, gemeistert: false } }
    freigeschaltet: [],   // Zeichen, die geübt werden dürfen
    fragenBeantwortet: false,
    eigeneWoerter: [],    // { wort, aufnahmeId, geprueft }
    verlauf: []           // { t, art, zeichen, ok }
  };
}

/* ---------- Einstellungen ---------- */

export async function einstellung(schluessel, standard = null) {
  const e = await hole('einstellungen', schluessel);
  return e ? e.wert : standard;
}

export async function setzeEinstellung(schluessel, wert) {
  return setze('einstellungen', { schluessel, wert });
}

/* ---------- Aufnahmen ---------- */

export async function aufnahmeSpeichern(profilId, wort, blob, quelle = 'wort') {
  const eintrag = {
    id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    profilId, wort, blob, quelle,
    erstellt: Date.now()
  };
  await setze('aufnahmen', eintrag);
  return eintrag;
}

export async function aufnahmenLaden(profilId) {
  const alle = await holeAlle('aufnahmen');
  return alle
    .filter(a => !profilId || a.profilId === profilId)
    .sort((a, b) => b.erstellt - a.erstellt);
}

export async function aufnahmeLoeschen(id) {
  return loesche('aufnahmen', id);
}

/* ---------- Speicher dauerhaft machen ---------- */

export async function speicherSichern() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      return await navigator.storage.persist();
    }
  } catch { /* egal */ }
  return false;
}
