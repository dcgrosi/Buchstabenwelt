// fragen.js — Sechs gesprochene Fragen direkt nach dem Anlegen des Profils.
// Nur Mikrofon-Knopf und Überspringen-Knopf. Kein Text ohne Symbol.

import { el, zeigen, kopf, karte, jubel } from './ui.js';
import { sprich, tonFreigeben } from './audio.js';
import * as auf from './aufnahme.js';
import { profilSpeichern, aufnahmeSpeichern } from './db.js';

export const FRAGEN = [
  { id: 'name',    bild: '🙂', text: 'Wie heißt du?' },
  { id: 'tier',    bild: '🐕', text: 'Hast du ein Haustier? Wie heißt es?' },
  { id: 'geschwister', bild: '👧', text: 'Wie heißen deine Geschwister?' },
  { id: 'kuscheltier', bild: '🧸', text: 'Wie heißt dein Kuscheltier?' },
  { id: 'freund',  bild: '🤝', text: 'Wer ist dein bester Freund?' },
  { id: 'essen',   bild: '🍕', text: 'Was isst du am liebsten?' }
];

const MAX_LAENGE = 12;

/**
 * Fragebogen anzeigen.
 * @param {object} profil
 * @param {Function} fertig  wird am Ende aufgerufen
 */
export function fragenStarten(profil, fertig) {
  let index = 0;
  let blob = null;
  let vorschlag = '';
  let nochEins = false;

  const bildschirm = () => {
    const frage = FRAGEN[index];
    const anzeige = el('div', { klasse: 'karte mitte' });

    const symbol = el('div', { stil: { fontSize: '72px', lineHeight: '1' }, text: frage.bild });
    const text = el('h2', { text: nochEins ? 'Und noch eins?' : frage.text });
    const hinweis = el('p', { klasse: 'leise', text: '' });

    const mikro = el('button', {
      klasse: 'knopf haupt',
      stil: { fontSize: '2rem', minWidth: '120px', minHeight: '90px' },
      text: '🎤',
      'aria-label': 'Aufnehmen'
    });
    const weiter = el('button', {
      klasse: 'knopf still', text: '⏭️', 'aria-label': 'Überspringen',
      stil: { minWidth: '90px' },
      onclick: () => { nochEins = false; weiterGehen(); }
    });
    const wiederholen = el('button', {
      klasse: 'knopf-rund', text: '🔊', 'aria-label': 'Frage noch einmal hören',
      onclick: () => sprich(nochEins ? 'Und noch eins?' : frage.text)
    });

    const bestaetigung = el('div', { klasse: 'reihe', stil: { justifyContent: 'center', display: 'none' } });

    let laeuftGerade = false;

    mikro.addEventListener('click', async () => {
      tonFreigeben();
      if (!auf.aufnahmeMoeglich()) {
        hinweis.textContent = 'Mikrofon geht hier nicht — bitte überspringen.';
        return;
      }
      if (!laeuftGerade) {
        try {
          await auf.starten();
          laeuftGerade = true;
          mikro.textContent = '⏹️';
          mikro.classList.add('gut');
          hinweis.textContent = '● Aufnahme läuft';
        } catch {
          hinweis.textContent = 'Mikrofon wurde nicht erlaubt.';
        }
        return;
      }
      laeuftGerade = false;
      mikro.textContent = '🎤';
      mikro.classList.remove('gut');
      hinweis.textContent = '';
      blob = await auf.stoppen();
      if (!blob) { hinweis.textContent = 'Da war nichts zu hören.'; return; }
      vorschlag = auf.wortSaeubern(await auf.erkennen(4000));
      abspielenUndFragen();
    });

    function abspielenUndFragen() {
      bestaetigung.style.display = 'flex';
      bestaetigung.replaceChildren(
        el('button', {
          klasse: 'knopf-rund', text: '▶️', 'aria-label': 'Anhören',
          onclick: () => {
            const url = URL.createObjectURL(blob);
            const a = new Audio(url);
            a.onended = () => URL.revokeObjectURL(url);
            a.play().catch(() => {});
          }
        }),
        el('button', {
          klasse: 'knopf gut', text: '✓', 'aria-label': 'Passt',
          onclick: () => speichern()
        }),
        el('button', {
          klasse: 'knopf still', text: '✗', 'aria-label': 'Noch mal',
          onclick: () => { blob = null; vorschlag = ''; bestaetigung.style.display = 'none'; }
        })
      );
    }

    async function speichern() {
      if (blob) {
        const eintrag = await aufnahmeSpeichern(profil.id, vorschlag || '', blob, frage.id);
        const zuLang = vorschlag.length > MAX_LAENGE;
        profil.eigeneWoerter.push({
          wort: vorschlag,
          aufnahmeId: eintrag.id,
          frage: frage.id,
          geprueft: false,
          zurueckgehalten: zuLang || !vorschlag
        });
        await profilSpeichern(profil);
        jubel('Danke!', '⭐');
      }
      blob = null; vorschlag = '';
      // Nach jeder beantworteten Frage einmal „Und noch eins?"
      if (!nochEins) { nochEins = true; zeichnen(); sprich('Und noch eins?'); return; }
      nochEins = false;
      weiterGehen();
    }

    anzeige.append(symbol, text, hinweis,
      el('div', { klasse: 'reihe', stil: { justifyContent: 'center', marginTop: '14px' } },
        [mikro, weiter, wiederholen]),
      bestaetigung);
    return anzeige;
  };

  function weiterGehen() {
    index++;
    if (index >= FRAGEN.length) {
      auf.freigeben();
      profil.fragenBeantwortet = true;
      profilSpeichern(profil).then(() => fertig(profil));
      return;
    }
    zeichnen();
    sprich(FRAGEN[index].text);
  }

  function zeichnen() {
    zeigen(
      kopf('Erzähl mir was', {
        zurueck: () => { auf.freigeben(); fertig(profil); }
      }),
      bildschirm(),
      el('p', { klasse: 'leise mitte', text: `${index + 1} / ${FRAGEN.length}` })
    );
  }

  zeichnen();
  sprich(FRAGEN[0].text);
}
