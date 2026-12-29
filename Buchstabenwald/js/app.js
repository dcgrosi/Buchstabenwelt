// app.js — Einstiegspunkt: Profile, Navigation, Service Worker.

import { el, zeigen, kopf, jubel } from './ui.js';
import { tonFreigeben, sprich } from './audio.js';
import { PROFILBILDER } from './data.js';
import { profileLaden, profilSpeichern, neuesProfil, speicherSichern } from './db.js';
import { profilAufraeumen } from './logik.js';
import { kindStart } from './kind.js';
import { elternTuer, elternBereich } from './eltern.js';
import { fragenStarten } from './fragen.js';

/* ---------- Service Worker ---------- */
if ('serviceWorker' in navigator) {
  let neuGeladen = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Neue Version hat übernommen — einmal neu laden, damit alles zusammenpasst.
    if (neuGeladen) return;
    neuGeladen = true;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => {
        // stündlich nach Updates schauen, ohne dass jemand etwas tun muss
        setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
      })
      .catch(() => {});
  });
}

/* ---------- Fehler nie stumm verschlucken ---------- */
window.addEventListener('error', e => zeigeFehler(e.message));
window.addEventListener('unhandledrejection', e => zeigeFehler(e.reason && e.reason.message));

let fehlerBalken = null;
function zeigeFehler(text) {
  if (!text) return;
  if (!fehlerBalken) {
    fehlerBalken = el('div', {
      stil: {
        position: 'fixed', left: '0', right: '0', bottom: '0', zIndex: '99',
        background: '#E8566E', color: '#fff', padding: '10px 16px', fontSize: '14px'
      },
      onclick: () => { fehlerBalken.remove(); fehlerBalken = null; }
    });
    document.body.appendChild(fehlerBalken);
  }
  fehlerBalken.textContent = 'Hinweis: ' + text + ' (tippen zum Ausblenden)';
}

/* ---------- Startbildschirm ---------- */

export async function start() {
  const profile = await profileLaden();
  profile.forEach(profilAufraeumen);

  const kacheln = profile.map(p => el('button', {
    klasse: 'profil',
    onclick: () => { tonFreigeben(); sprich(p.name); oeffneProfil(p); }
  }, [
    el('div', { klasse: 'bild' }, [
      p.foto ? el('img', { src: p.foto, alt: '' }) : el('span', { text: p.bild })
    ]),
    el('span', { klasse: 'name', text: p.name }),
    el('span', { klasse: 'sterne', text: `⭐ ${p.sterne}` })
  ]));

  kacheln.push(el('button', {
    klasse: 'profil neu',
    onclick: () => { tonFreigeben(); profilAnlegen(); }
  }, [
    el('div', { klasse: 'bild' }, [el('span', { text: '＋' })]),
    el('span', { klasse: 'name', text: 'Neu' }),
    el('span', { klasse: 'sterne', text: 'Profil anlegen' })
  ]));

  zeigen(
    kopf('Buchstabenwald', {
      rechts: [
        el('button', {
          klasse: 'knopf-rund', text: '🔒', 'aria-label': 'Elternbereich',
          onclick: () => elternTuer(start, () => elternBereich(start, start))
        })
      ]
    }),
    el('div', { klasse: 'profile' }, kacheln),
    profile.length === 0
      ? el('p', { klasse: 'hinweis', text: 'Zum Start ein Profil für jedes Kind anlegen. Alle Daten bleiben auf diesem Gerät.' })
      : null
  );
}

function oeffneProfil(profil) {
  if (!profil.fragenBeantwortet) {
    fragenStarten(profil, () => kindStart(profil, start));
    return;
  }
  kindStart(profil, start);
}

/* ---------- Profil anlegen ---------- */

function profilAnlegen() {
  let bild = PROFILBILDER[0];
  let foto = null;

  const vorschau = el('div', { klasse: 'vorschau' }, [el('span', { text: bild })]);

  function vorschauSetzen() {
    vorschau.replaceChildren(
      foto ? el('img', { src: foto, alt: '' }) : el('span', { text: bild })
    );
  }

  const nameFeld = el('input', { type: 'text', placeholder: 'Name', maxlength: '14', autocapitalize: 'words' });

  const wahl = el('div', { klasse: 'icon-wahl' }, PROFILBILDER.map(b =>
    el('button', {
      text: b, 'aria-pressed': b === bild ? 'true' : 'false',
      onclick: (e) => {
        bild = b; foto = null;
        [...wahl.children].forEach(k => k.setAttribute('aria-pressed', 'false'));
        e.currentTarget.setAttribute('aria-pressed', 'true');
        vorschauSetzen();
      }
    })
  ));

  // iOS/Safari ignoriert `hidden` bei File-Inputs — darum sichtbar, aber unauffällig.
  const dateiFeld = el('input', {
    type: 'file', accept: 'image/*',
    stil: {
      position: 'absolute', width: '1px', height: '1px',
      opacity: '0', overflow: 'hidden', pointerEvents: 'none'
    },
    onchange: (e) => {
      const datei = e.target.files && e.target.files[0];
      if (!datei) return;
      verkleinern(datei).then(d => { foto = d; vorschauSetzen(); })
        .catch(() => jubel('Bild konnte nicht gelesen werden', '⚠️'));
    }
  });

  zeigen(
    kopf('Neues Profil', { zurueck: start }),
    el('div', { klasse: 'karte' }, [
      vorschau,
      el('div', { klasse: 'feld' }, [el('label', { text: 'Name' }), nameFeld]),
      el('div', { klasse: 'feld' }, [
        el('label', { text: 'Bild wählen' }),
        wahl,
        el('div', { klasse: 'reihe', stil: { marginTop: '12px' } }, [
          dateiFeld,
          el('button', {
            klasse: 'knopf still', text: '📷 Foto vom Gerät',
            onclick: () => dateiFeld.click()
          }),
          foto ? null : null
        ])
      ]),
      el('div', { klasse: 'reihe rechts' }, [
        el('button', { klasse: 'knopf still', text: 'Abbrechen', onclick: start }),
        el('button', {
          klasse: 'knopf haupt', text: 'Anlegen',
          onclick: async () => {
            const name = (nameFeld.value || '').trim();
            if (!name) { jubel('Bitte einen Namen eingeben', '✏️'); nameFeld.focus(); return; }
            const p = profilAufraeumen(neuesProfil(name, bild));
            p.foto = foto;
            await profilSpeichern(p);
            await speicherSichern();
            jubel('Willkommen, ' + name, '🎉');
            fragenStarten(p, () => kindStart(p, start));
          }
        })
      ])
    ])
  );
}

/** Foto auf 256px verkleinern und als DataURL ablegen. */
function verkleinern(datei, kante = 256) {
  return new Promise((auf, ab) => {
    const leser = new FileReader();
    leser.onerror = () => ab(new Error('Lesefehler'));
    leser.onload = () => {
      const bild = new Image();
      bild.onerror = () => ab(new Error('Bildfehler'));
      bild.onload = () => {
        const seite = Math.min(bild.width, bild.height);
        const c = document.createElement('canvas');
        c.width = kante; c.height = kante;
        const ctx = c.getContext('2d');
        ctx.drawImage(bild,
          (bild.width - seite) / 2, (bild.height - seite) / 2, seite, seite,
          0, 0, kante, kante);
        auf(c.toDataURL('image/jpeg', 0.82));
      };
      bild.src = leser.result;
    };
    leser.readAsDataURL(datei);
  });
}

/* ---------- Los ---------- */
speicherSichern();

function notlauf(e) {
  zeigeFehler(e && e.message);
  zeigen(el('div', { klasse: 'karte' }, [
    el('h2', { text: 'Die App kann gerade nicht speichern' }),
    el('p', { text: 'Meist hilft: Seite neu laden. Falls der Browser im privaten Modus läuft, bitte ein normales Fenster benutzen — sonst kann der Fortschritt nicht gesichert werden.' }),
    el('button', { klasse: 'knopf haupt', text: '🔄 Neu laden', onclick: () => location.reload() })
  ]));
}

start().catch(notlauf);
