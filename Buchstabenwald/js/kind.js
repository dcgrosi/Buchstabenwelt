// kind.js — Alles, was das Kind sieht.
// Regel: kein Text ohne Symbol, nur freundliche Rückmeldungen.

import { el, zeigen, kopf, karte, jubel, fortschritt, sternchip, lautsprecher } from './ui.js';
import { sprich, sprichLaut, sprichWort, sprichLautfolge, tonFreigeben, schweigen, spielAufnahme } from './audio.js';
import { zeichenInfo, belohnungFuer, BELOHNUNGEN } from './data.js';
import { hole } from './db.js';
import { profilSpeichern } from './db.js';
import {
  profilAufraeumen, ergebnisBuchen, naechstesZeichen, auswahlBauen,
  standZeichen, sterneFuer, diktatWoerter, mischen, ZYKLUS_LAENGE
} from './logik.js';
import { schreibFeld } from './schreiben.js';

const LOB = ['Super!', 'Toll gemacht!', 'Genau!', 'Klasse!', 'Richtig!', 'Prima!'];
const MUT = ['Fast!', 'Probier noch mal.', 'Gleich hast du es.', 'Noch einmal.'];

const zufall = liste => liste[Math.floor(Math.random() * liste.length)];

/* ==================== Startbildschirm ==================== */

export function kindStart(profil, zurueck) {
  profilAufraeumen(profil);
  const b = belohnungFuer(profil.sterne);

  const kachel = (symbol, titel, unter, beiKlick, gesperrt = false) =>
    el('button', {
      klasse: 'kachel' + (gesperrt ? ' gesperrt' : ''),
      disabled: gesperrt,
      onclick: () => { tonFreigeben(); sprich(titel); if (!gesperrt) setTimeout(beiKlick, 120); }
    }, [
      el('span', { klasse: 'symbol', text: symbol }),
      el('span', { klasse: 'titel', text: titel }),
      el('span', { klasse: 'unter', text: unter })
    ]);

  const wortAnzahl = diktatWoerter(profil).length;

  zeigen(
    kopf(profil.name, {
      zurueck,
      rechts: [sternchip(profil.sterne)]
    }),
    el('div', { klasse: 'kacheln' }, [
      kachel('👂', 'Hören', 'Welcher Laut ist das?', () => uebungHoeren(profil, () => kindStart(profil, zurueck))),
      kachel('✍️', 'Schreiben', 'Buchstaben nachfahren', () => uebungSchreiben(profil, () => kindStart(profil, zurueck))),
      kachel('📝', 'Wörter', wortAnzahl ? `${wortAnzahl} Wörter` : 'Erst Buchstaben üben',
        () => uebungDiktat(profil, () => kindStart(profil, zurueck)), wortAnzahl === 0),
      kachel(b.bild, 'Mein Wald', b.name, () => belohnungsBildschirm(profil, () => kindStart(profil, zurueck)))
    ]),
    el('div', { klasse: 'karte' }, [
      el('h2', { text: 'Meine Buchstaben' }),
      el('div', { klasse: 'zeichenraster' },
        profil.freigeschaltet.map(z => {
          const s = standZeichen(profil, z);
          const sterne = sterneFuer(s);
          return el('button', {
            klasse: 'zeichenkarte',
            onclick: () => { tonFreigeben(); sprichLaut(z); }
          }, [
            el('span', { klasse: 'gross', text: z }),
            el('span', { klasse: 'mini-sterne', text: '⭐'.repeat(sterne) || '·' })
          ]);
        })
      )
    ])
  );
}

/* ==================== Zyklus-Pause ==================== */

function zyklusPause(profil, weiter, zurueck) {
  const b = belohnungFuer(profil.sterne);
  schweigen();
  sprich('Geschafft! Magst du weitermachen?');
  zeigen(
    kopf('Geschafft!', { zurueck }),
    el('div', { klasse: 'karte mitte' }, [
      el('div', { stil: { fontSize: '84px' }, text: b.bild }),
      el('h2', { text: `${ZYKLUS_LAENGE} Aufgaben!` }),
      sternchip(profil.sterne),
      el('div', { klasse: 'reihe', stil: { justifyContent: 'center', marginTop: '18px' } }, [
        el('button', { klasse: 'knopf haupt', text: '▶️ Weiter', onclick: () => { tonFreigeben(); weiter(); } }),
        el('button', { klasse: 'knopf still', text: '🏡 Fertig', onclick: zurueck })
      ])
    ])
  );
}

/* ==================== Übung: Hören ==================== */

export function uebungHoeren(profil, zurueck) {
  let letztes = null;

  function runde() {
    profilAufraeumen(profil);
    const ziel = naechstesZeichen(profil, letztes);
    if (!ziel) return zurueck();
    letztes = ziel;
    const auswahl = auswahlBauen(profil, ziel, Math.min(4, profil.freigeschaltet.length));
    const info = zeichenInfo(ziel);
    let beantwortet = false;

    const kacheln = auswahl.map(z => el('button', {
      klasse: 'zeichenkachel', text: z,
      onclick: (e) => antwort(z, e.currentTarget)
    }));

    async function antwort(z, knopf) {
      if (beantwortet) return;
      const richtig = z === ziel;
      if (richtig) {
        beantwortet = true;
        knopf.classList.add('richtig');
        sprichLaut(ziel);
        const r = ergebnisBuchen(profil, ziel, true, 'hoeren');
        jubel(zufall(LOB), '⭐');
        await profilSpeichern(profil);
        if (r.neuGemeistert) jubel(`${ziel} kannst du!`, '🏅', 1800);
        setTimeout(() => {
          if (r.zyklusVoll) zyklusPause(profil, runde, zurueck); else runde();
        }, 1100);
      } else {
        knopf.classList.add('falsch');
        setTimeout(() => knopf.classList.remove('falsch'), 400);
        ergebnisBuchen(profil, ziel, false, 'hoeren');
        profilSpeichern(profil);
        sprich(zufall(MUT));
      }
    }

    zeigen(
      kopf('Hören', {
        zurueck,
        rechts: [lautsprecher(() => sprichLaut(ziel), 'Laut noch einmal hören')]
      }),
      fortschritt(profil.zyklus / ZYKLUS_LAENGE),
      el('div', { klasse: 'karte mitte', 'data-ziel': ziel }, [
        el('button', {
          klasse: 'knopf haupt',
          stil: { fontSize: '2.4rem', minWidth: '160px', minHeight: '110px' },
          text: '🔊', 'aria-label': 'Laut hören',
          onclick: () => { tonFreigeben(); sprichLaut(ziel); }
        }),
        el('p', { klasse: 'leise', stil: { marginTop: '14px' }, text: 'Tippe den Buchstaben an.' }),
        el('div', { klasse: 'wahl' }, kacheln)
      ])
    );
    // Aufgabe direkt vorlesen
    sprichLaut(ziel);
  }

  tonFreigeben();
  runde();
}

/* ==================== Übung: Schreiben ==================== */

export function uebungSchreiben(profil, zurueck) {
  let letztes = null;

  function runde() {
    profilAufraeumen(profil);
    const ziel = naechstesZeichen(profil, letztes);
    if (!ziel) return zurueck();
    letztes = ziel;
    const info = zeichenInfo(ziel);

    const hinweis = el('p', { klasse: 'leise mitte', text: 'Fahr den Buchstaben nach.' });

    const feld = schreibFeld(ziel, {
      stufe: profil.schwierigkeit || 'normal',
      groesse: 340,
      beiHinweis: ({ ok, text, hilfe }) => {
        hinweis.textContent = text;
        if (!ok) {
          sprich(text);
          if (hilfe) hinweis.textContent = text + ' Folge dem Pfeil ab dem roten Punkt.';
        }
      },
      beiFertig: async () => {
        const r = ergebnisBuchen(profil, ziel, true, 'schreiben');
        jubel(zufall(LOB), '✍️');
        sprichLaut(ziel);
        await profilSpeichern(profil);
        if (r.neuGemeistert) jubel(`${ziel} kannst du!`, '🏅', 1800);
        setTimeout(() => {
          if (r.zyklusVoll) zyklusPause(profil, runde, zurueck); else runde();
        }, 1300);
      }
    });

    zeigen(
      kopf('Schreiben', {
        zurueck,
        rechts: [lautsprecher(() => sprichLaut(ziel), 'Laut hören')]
      }),
      fortschritt(profil.zyklus / ZYKLUS_LAENGE),
      el('div', { klasse: 'karte mitte' }, [
        el('div', { stil: { fontSize: '46px', lineHeight: '1' }, text: info ? info.bild : '✍️' }),
        el('h2', { text: ziel }),
        feld,
        hinweis,
        el('div', { klasse: 'reihe', stil: { justifyContent: 'center' } }, [
          el('button', { klasse: 'knopf still', text: '🔄', 'aria-label': 'Noch mal',
            onclick: () => { feld.zuruecksetzen(); hinweis.textContent = 'Fahr den Buchstaben nach.'; } }),
          el('button', { klasse: 'knopf still', text: '⏭️', 'aria-label': 'Anderer Buchstabe',
            onclick: () => runde() })
        ])
      ])
    );
    sprich(`Schreib ${info ? info.laut : ziel}`, { tempo: 0.8 });
  }

  tonFreigeben();
  runde();
}

/* ==================== Übung: Wörter / Diktat ==================== */

export function uebungDiktat(profil, zurueck) {
  let letztes = null;

  function runde() {
    profilAufraeumen(profil);
    const woerter = diktatWoerter(profil);
    if (woerter.length === 0) return zurueck();
    const kandidaten = woerter.filter(w => w.w !== letztes);
    const ziel = zufall(kandidaten.length ? kandidaten : woerter);
    letztes = ziel.w;

    const buchstaben = [...ziel.w];
    const gefuellt = new Array(buchstaben.length).fill(null);
    let pos = 0;

    const plaetze = buchstaben.map(() => el('div', { klasse: 'platz', text: '' }));
    const ablage = el('div', { klasse: 'wortablage' }, plaetze);

    // Auswahl: richtige Buchstaben + einige Ablenker
    const extras = mischen(profil.freigeschaltet.filter(z => !buchstaben.includes(z))).slice(0, 4);
    const angebot = mischen([...new Set([...buchstaben, ...extras])]);

    const wahl = el('div', { klasse: 'wahl' });
    function angebotZeichnen() {
      wahl.replaceChildren(...angebot.map(z => el('button', {
        klasse: 'zeichenkachel klein', text: z,
        onclick: (e) => tippen(z, e.currentTarget)
      })));
    }
    angebotZeichnen();

    function vorlesen() {
      if (ziel.eigen && ziel.aufnahmeId) {
        hole('aufnahmen', ziel.aufnahmeId).then(a => {
          if (a && a.blob) spielAufnahme(a.blob); else sprichWort(ziel.w);
        });
      } else {
        sprichWort(ziel.w);
      }
    }

    async function tippen(z, knopf) {
      if (pos >= buchstaben.length) return;
      if (z === buchstaben[pos]) {
        gefuellt[pos] = z;
        plaetze[pos].textContent = z;
        plaetze[pos].classList.add('gefuellt');
        sprichLaut(z);
        pos++;
        if (pos === buchstaben.length) {
          const r = ergebnisBuchen(profil, buchstaben[buchstaben.length - 1], true, 'wort');
          profil.sterne += 2;
          jubel(ziel.w, '🎉', 1600);
          sprichWort(ziel.w);
          await profilSpeichern(profil);
          setTimeout(() => {
            if (r.zyklusVoll) zyklusPause(profil, runde, zurueck); else runde();
          }, 1600);
        }
      } else {
        knopf.classList.add('falsch');
        setTimeout(() => knopf.classList.remove('falsch'), 400);
        ergebnisBuchen(profil, buchstaben[pos], false, 'wort');
        profilSpeichern(profil);
        sprichLaut(buchstaben[pos]);
      }
    }

    zeigen(
      kopf('Wörter', {
        zurueck,
        rechts: [
          lautsprecher(() => vorlesen(), 'Wort hören'),
          el('button', {
            klasse: 'knopf-rund', text: '🐌', 'aria-label': 'Laute einzeln hören',
            onclick: () => sprichLautfolge(ziel.w)
          })
        ]
      }),
      fortschritt(profil.zyklus / ZYKLUS_LAENGE),
      el('div', { klasse: 'karte mitte' }, [
        el('div', { stil: { fontSize: '64px', lineHeight: '1' }, text: ziel.bild || '📝' }),
        ablage,
        el('p', { klasse: 'leise', text: 'Tippe die Buchstaben der Reihe nach.' }),
        wahl
      ])
    );
    vorlesen();
  }

  tonFreigeben();
  runde();
}

/* ==================== Belohnungen ==================== */

export function belohnungsBildschirm(profil, zurueck) {
  const jetzt = belohnungFuer(profil.sterne);
  const naechste = BELOHNUNGEN.find(b => b.ab > profil.sterne);

  zeigen(
    kopf('Mein Wald', { zurueck, rechts: [sternchip(profil.sterne)] }),
    el('div', { klasse: 'karte mitte' }, [
      el('div', { stil: { fontSize: '96px', lineHeight: '1' }, text: jetzt.bild }),
      el('h2', { text: jetzt.name }),
      naechste
        ? el('div', {}, [
            fortschritt((profil.sterne - jetzt.ab) / Math.max(1, naechste.ab - jetzt.ab)),
            el('p', { klasse: 'leise', text: `Noch ${naechste.ab - profil.sterne} ⭐ bis ${naechste.bild}` })
          ])
        : el('p', { klasse: 'leise', text: 'Alles freigespielt! 🎉' })
    ]),
    el('div', { klasse: 'karte' }, [
      el('h2', { text: 'Gesammelt' }),
      el('div', { klasse: 'wahl' },
        BELOHNUNGEN.map(b => el('div', {
          klasse: 'zeichenkachel klein',
          stil: { opacity: profil.sterne >= b.ab ? '1' : '.3' },
          text: b.bild,
          title: b.name
        }))
      )
    ])
  );
  sprich(`Dein Wald: ${jetzt.name}`);
}
