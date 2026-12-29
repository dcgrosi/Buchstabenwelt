// eltern.js — PIN-geschützter Bereich für Erwachsene. Hier darf Text stehen.

import { el, zeigen, kopf, jubel, frage } from './ui.js';
import { spielAufnahme, sprich } from './audio.js';
import {
  profileLaden, profilSpeichern, profilLoeschen,
  einstellung, setzeEinstellung, aufnahmenLaden, aufnahmeLoeschen
} from './db.js';
import { statistik, profilAufraeumen, reihenfolge, standZeichen } from './logik.js';
import { STUFEN, ALLE_ZEICHEN } from './data.js';
import { fragenStarten } from './fragen.js';

/* ==================== PIN ==================== */

export async function elternTuer(zurueck, weiter) {
  const gespeichert = await einstellung('pin', null);
  if (!gespeichert) return pinAnlegen(zurueck, weiter);
  return pinAbfragen(gespeichert, zurueck, weiter);
}

function pinMaske(titel, unterText, beiFertig, zurueck) {
  let eingabe = '';
  const punkte = el('div', { klasse: 'pinfeld' },
    [0, 1, 2, 3].map(() => el('span')));

  function zeichnePunkte() {
    [...punkte.children].forEach((p, i) => p.classList.toggle('voll', i < eingabe.length));
  }

  function taste(z) {
    if (z === '←') eingabe = eingabe.slice(0, -1);
    else if (eingabe.length < 4) eingabe += z;
    zeichnePunkte();
    if (eingabe.length === 4) {
      const wert = eingabe;
      setTimeout(() => {
        eingabe = ''; zeichnePunkte();
        beiFertig(wert);
      }, 150);
    }
  }

  const tasten = el('div', { klasse: 'tasten' },
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '←']
      .map(z => z === ''
        ? el('div')
        : el('button', { text: z, onclick: () => taste(z) })));

  zeigen(
    kopf(titel, { zurueck }),
    el('div', { klasse: 'karte mitte' }, [
      el('p', { text: unterText }),
      punkte,
      tasten
    ])
  );
}

function pinAnlegen(zurueck, weiter) {
  let erster = null;
  const schritt = () => pinMaske(
    'Eltern-PIN festlegen',
    erster ? 'Bitte noch einmal eingeben.' : 'Vier Ziffern wählen — die Kinder sollen sie nicht kennen.',
    async (wert) => {
      if (!erster) { erster = wert; schritt(); return; }
      if (erster !== wert) {
        erster = null;
        jubel('Stimmt nicht überein', '⚠️');
        schritt();
        return;
      }
      await setzeEinstellung('pin', wert);
      weiter();
    },
    zurueck
  );
  schritt();
}

function pinAbfragen(richtig, zurueck, weiter) {
  let fehlversuche = 0;
  const zeigen_ = () => pinMaske('Elternbereich', 'PIN eingeben', (wert) => {
    if (wert === richtig) return weiter();
    fehlversuche++;
    jubel(fehlversuche >= 3 ? 'PIN vergessen? Siehe LIESMICH.' : 'Falscher PIN', '🔒');
    zeigen_();
  }, zurueck);
  zeigen_();
}

/* ==================== Übersicht ==================== */

export async function elternBereich(zurueck, beiProfilAenderung) {
  const profile = await profileLaden();

  const abschnitte = [
    kopf('Elternbereich', { zurueck }),
    el('div', { klasse: 'karte' }, [
      el('h2', { text: 'Kinder' }),
      profile.length === 0
        ? el('p', { klasse: 'leise', text: 'Noch kein Profil angelegt.' })
        : el('ul', { klasse: 'liste' }, profile.map(p => {
            profilAufraeumen(p);
            const s = statistik(p);
            return el('li', {}, [
              el('div', { klasse: 'mini' }, [
                p.foto ? el('img', { src: p.foto, alt: '' }) : el('span', { text: p.bild })
              ]),
              el('div', { klasse: 'wachsen' }, [
                el('strong', { text: p.name }),
                el('div', { klasse: 'leise', text: `${s.gemeistert}/${s.gesamtZeichen} Zeichen · ${s.sterne} ⭐ · ${s.quote}% richtig` })
              ]),
              el('button', { klasse: 'knopf still', text: 'Öffnen',
                onclick: () => kindDetail(p, () => elternBereich(zurueck, beiProfilAenderung), beiProfilAenderung) })
            ]);
          }))
    ]),
    el('div', { klasse: 'karte' }, [
      el('h2', { text: 'App' }),
      el('div', { klasse: 'reihe' }, [
        el('button', { klasse: 'knopf still', text: 'PIN ändern', onclick: () => pinAendern(zurueck, beiProfilAenderung) }),
        el('button', { klasse: 'knopf still', text: 'Daten sichern', onclick: () => sicherungExport(profile) }),
        el('button', { klasse: 'knopf still', text: 'Nach Update suchen', onclick: () => aktualisieren() })
      ]),
      el('p', { klasse: 'hinweis', stil: { marginTop: '14px' },
        html: 'Alle Daten bleiben auf diesem Gerät. Beim Löschen der Browserdaten sind sie weg — darum ab und zu sichern.' })
    ])
  ];

  zeigen(...abschnitte);
}

function pinAendern(zurueck, beiProfilAenderung) {
  pinAnlegen(() => elternBereich(zurueck, beiProfilAenderung),
             () => { jubel('PIN geändert', '🔑'); elternBereich(zurueck, beiProfilAenderung); });
}

async function aktualisieren() {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) { await reg.update(); jubel('Suche läuft …', '🔄'); }
    setTimeout(() => location.reload(), 1200);
  } catch { location.reload(); }
}

function sicherungExport(profile) {
  const daten = JSON.stringify({ version: 6, erstellt: new Date().toISOString(), profile }, null, 2);
  const blob = new Blob([daten], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `buchstabenwald-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  jubel('Gesichert', '💾');
}

/* ==================== Kind-Detail ==================== */

async function kindDetail(profil, zurueck, beiProfilAenderung) {
  profilAufraeumen(profil);
  const s = statistik(profil);
  const aufnahmen = await aufnahmenLaden(profil.id);

  const wert = (zahl, text) => el('div', {}, [el('strong', { text: String(zahl) }), el('span', { text })]);

  const stufeWahl = el('select', {
    onchange: async e => { profil.stufe = e.target.value; await profilSpeichern(profil); jubel('Gespeichert', '✅'); }
  }, STUFEN.map(st => el('option', { value: st.id, selected: profil.stufe === st.id, text: `${st.bild} ${st.name}` })));

  const schwereWahl = el('select', {
    onchange: async e => { profil.schwierigkeit = e.target.value; await profilSpeichern(profil); jubel('Gespeichert', '✅'); }
  }, [
    ['locker', 'Locker — großzügig bewerten'],
    ['normal', 'Normal'],
    ['streng', 'Streng — genaue Strichführung']
  ].map(([v, t]) => el('option', { value: v, selected: (profil.schwierigkeit || 'normal') === v, text: t })));

  // Wortliste aus dem Fragebogen prüfen
  const wortListe = el('ul', { klasse: 'liste' });
  function wortListeZeichnen() {
    const eintraege = profil.eigeneWoerter || [];
    wortListe.replaceChildren(...(eintraege.length ? eintraege.map((w, i) => {
      const feld = el('input', { type: 'text', value: w.wort || '', placeholder: 'Wort eintippen' });
      const aufnahme = aufnahmen.find(a => a.id === w.aufnahmeId);
      return el('li', {}, [
        el('button', {
          klasse: 'knopf-rund', text: '▶️', 'aria-label': 'Anhören',
          disabled: !aufnahme,
          onclick: () => aufnahme && spielAufnahme(aufnahme.blob)
        }),
        el('div', { klasse: 'wachsen' }, [
          feld,
          w.zurueckgehalten ? el('span', { klasse: 'leise', text: 'Vorschlag zurückgehalten — bitte selbst eintragen.' }) : null
        ]),
        el('button', {
          klasse: 'knopf gut', text: '✓',
          onclick: async () => {
            const neu = (feld.value || '').toUpperCase().replace(/[^A-ZÄÖÜSS]/g, '');
            if (!neu) { jubel('Bitte Wort eintragen', '⚠️'); return; }
            w.wort = neu; w.geprueft = true; w.zurueckgehalten = false;
            await profilSpeichern(profil);
            jubel('Freigegeben', '✅');
            wortListeZeichnen();
          }
        }),
        el('button', {
          klasse: 'knopf still', text: '🗑️',
          onclick: async () => {
            if (!await frage(`„${w.wort || 'Aufnahme'}" wirklich löschen?`)) return;
            if (w.aufnahmeId) await aufnahmeLoeschen(w.aufnahmeId);
            profil.eigeneWoerter.splice(i, 1);
            await profilSpeichern(profil);
            wortListeZeichnen();
          }
        }),
        w.geprueft ? el('span', { klasse: 'marke', text: 'aktiv' }) : null
      ]);
    }) : [el('li', {}, [el('span', { klasse: 'leise', text: 'Noch keine eigenen Wörter aufgenommen.' })])]));
  }
  wortListeZeichnen();

  zeigen(
    kopf(profil.name, { zurueck }),

    el('div', { klasse: 'karte' }, [
      el('h2', { text: 'Fortschritt' }),
      el('div', { klasse: 'werte' }, [
        wert(s.gemeistert, 'gemeistert'),
        wert(s.offen, 'in Übung'),
        wert(s.sterne, 'Sterne'),
        wert(s.quote + '%', 'richtig'),
        wert(s.heuteAufgaben, 'heute')
      ]),
      s.schwach.length
        ? el('p', { klasse: 'hinweis', stil: { marginTop: '14px' },
            text: 'Fällt noch schwer: ' + s.schwach.join(', ') })
        : null
    ]),

    el('div', { klasse: 'karte' }, [
      el('h2', { text: 'Alle Zeichen' }),
      el('div', { klasse: 'zeichenraster klein' }, reihenfolge().map(z => {
        const st = standZeichen(profil, z);
        const offen = profil.freigeschaltet.includes(z);
        return el('button', {
          klasse: 'zeichenkarte' + (offen ? '' : ' gesperrt'),
          title: `${st.richtig}/${st.versuche}`,
          onclick: async () => {
            if (offen) return;
            profil.freigeschaltet.push(z);
            await profilSpeichern(profil);
            jubel(z + ' freigeschaltet', '🔓');
            kindDetail(profil, zurueck, beiProfilAenderung);
          }
        }, [
          el('span', { klasse: 'gross', text: z }),
          el('span', { klasse: 'mini-sterne', text: st.gemeistert ? '🏅' : (offen ? `${st.richtig}/${st.versuche}` : '🔒') })
        ]);
      })),
      el('p', { klasse: 'leise', text: 'Gesperrte Zeichen antippen, um sie vorzeitig freizuschalten.' })
    ]),

    el('div', { klasse: 'karte' }, [
      el('h2', { text: 'Einstellungen' }),
      el('div', { klasse: 'feld' }, [el('label', { text: 'Wortstufe' }), stufeWahl]),
      el('div', { klasse: 'feld' }, [el('label', { text: 'Bewertung beim Schreiben' }), schwereWahl]),
      el('div', { klasse: 'reihe' }, [
        el('button', {
          klasse: 'knopf still', text: '🎤 Fragen noch mal stellen',
          onclick: () => fragenStarten(profil, () => kindDetail(profil, zurueck, beiProfilAenderung))
        }),
        el('button', {
          klasse: 'knopf still', text: '🔊 Ton prüfen',
          onclick: () => tonDiagnose(() => kindDetail(profil, zurueck, beiProfilAenderung))
        })
      ])
    ]),

    el('div', { klasse: 'karte' }, [
      el('h2', { text: 'Eigene Wörter' }),
      el('p', { klasse: 'leise', text: 'Aufnahme anhören, Schreibweise prüfen, dann freigeben. Nur freigegebene Wörter tauchen im Diktat auf.' }),
      wortListe
    ]),

    el('div', { klasse: 'karte' }, [
      el('h2', { text: 'Alle Aufnahmen' }),
      aufnahmen.length === 0
        ? el('p', { klasse: 'leise', text: 'Keine Aufnahmen vorhanden.' })
        : el('ul', { klasse: 'liste' }, aufnahmen.map(a => el('li', {}, [
            el('button', { klasse: 'knopf-rund', text: '▶️', onclick: () => spielAufnahme(a.blob) }),
            el('div', { klasse: 'wachsen' }, [
              el('strong', { text: a.wort || '(ohne Text)' }),
              el('div', { klasse: 'leise', text: `${a.quelle} · ${new Date(a.erstellt).toLocaleString('de-DE')}` })
            ]),
            el('button', {
              klasse: 'knopf still', text: '🗑️',
              onclick: async () => {
                if (!await frage('Aufnahme löschen?')) return;
                await aufnahmeLoeschen(a.id);
                kindDetail(profil, zurueck, beiProfilAenderung);
              }
            })
          ])))
    ]),

    el('div', { klasse: 'karte' }, [
      el('h2', { text: 'Gefahrenzone' }),
      el('div', { klasse: 'reihe' }, [
        el('button', {
          klasse: 'knopf still', text: 'Fortschritt zurücksetzen',
          onclick: async () => {
            if (!await frage(`Fortschritt von ${profil.name} wirklich zurücksetzen?`)) return;
            profil.zeichen = {}; profil.sterne = 0; profil.zyklus = 0;
            profil.freigeschaltet = []; profil.verlauf = [];
            profilAufraeumen(profil);
            await profilSpeichern(profil);
            jubel('Zurückgesetzt', '🔄');
            kindDetail(profil, zurueck, beiProfilAenderung);
          }
        }),
        el('button', {
          klasse: 'knopf haupt', text: 'Profil löschen',
          onclick: async () => {
            if (!await frage(`Profil ${profil.name} mit allen Daten löschen?`, 'Löschen', 'Abbrechen')) return;
            await profilLoeschen(profil.id);
            beiProfilAenderung && beiProfilAenderung();
            zurueck();
          }
        })
      ])
    ])
  );
}

/* ==================== Tondiagnose ==================== */

export function tonDiagnose(zurueck) {
  const ergebnis = el('ul', { klasse: 'liste' });

  const zeile = (text, wert) => el('li', {}, [
    el('span', { text: wert ? '✅' : '⚠️' }),
    el('span', { klasse: 'wachsen', text })
  ]);

  ergebnis.append(
    zeile('Sprachausgabe im Browser vorhanden', 'speechSynthesis' in window),
    zeile('Stimmen geladen', ('speechSynthesis' in window) && window.speechSynthesis.getVoices().length > 0),
    zeile('Deutsche Stimme gefunden',
      ('speechSynthesis' in window) && window.speechSynthesis.getVoices().some(v => v.lang && v.lang.startsWith('de'))),
    zeile('Mikrofon nutzbar', !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)),
    zeile('Spracherkennung verfügbar', !!(window.SpeechRecognition || window.webkitSpeechRecognition)),
    zeile('Online (nur für Erkennung nötig)', navigator.onLine)
  );

  zeigen(
    kopf('Ton prüfen', { zurueck }),
    el('div', { klasse: 'karte' }, [
      el('button', {
        klasse: 'knopf haupt', text: '🔊 Testton abspielen',
        onclick: () => sprich('Hallo! Ich bin der Buchstabenwald.')
      }),
      el('p', { klasse: 'leise', stil: { marginTop: '12px' },
        text: 'Auf dem iPad muss der Ton einmal durch Antippen freigegeben werden. Wenn nichts zu hören ist: Lautlos-Schalter und Lautstärke prüfen.' }),
      ergebnis
    ])
  );
}
