// ui.js — kleine Helfer zum Bauen der Oberfläche. Kein Framework.

export function el(tag, eigenschaften = {}, kinder = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(eigenschaften)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'klasse') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'stil') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const kind of [].concat(kinder)) {
    if (kind === null || kind === undefined || kind === false) continue;
    e.appendChild(typeof kind === 'string' ? document.createTextNode(kind) : kind);
  }
  return e;
}

export function leeren(knoten) {
  while (knoten.firstChild) knoten.removeChild(knoten.firstChild);
  return knoten;
}

export function wurzel() {
  return document.getElementById('app');
}

export function zeigen(...knoten) {
  const w = leeren(wurzel());
  knoten.forEach(k => k && w.appendChild(k));
  window.scrollTo(0, 0);
  return w;
}

/** Kopfzeile mit Zurück-Knopf und optionalem Lautsprecher. */
export function kopf(titel, { zurueck = null, rechts = [] } = {}) {
  return el('div', { klasse: 'kopf' }, [
    zurueck && el('button', {
      klasse: 'knopf-rund', 'aria-label': 'Zurück', onclick: zurueck, text: '←'
    }),
    el('h1', { text: titel }),
    el('div', { klasse: 'rechts' }, rechts)
  ]);
}

/** Sprechknopf — ruft die Funktion synchron im Klick auf (wichtig für iOS). */
export function lautsprecher(beiKlick, beschriftung = 'Vorlesen') {
  return el('button', {
    klasse: 'knopf-rund', 'aria-label': beschriftung, text: '🔊',
    onclick: (e) => { e.preventDefault(); beiKlick(); }
  });
}

let jubelKnoten = null;
export function jubel(text, symbol = '⭐', dauer = 1400) {
  if (jubelKnoten) jubelKnoten.remove();
  jubelKnoten = el('div', { klasse: 'jubel' }, [
    el('span', { klasse: 'sym', text: symbol }),
    el('span', { text })
  ]);
  document.body.appendChild(jubelKnoten);
  const meiner = jubelKnoten;
  setTimeout(() => {
    meiner.classList.add('weg');
    setTimeout(() => { meiner.remove(); if (jubelKnoten === meiner) jubelKnoten = null; }, 400);
  }, dauer);
}

export function fortschritt(anteil) {
  return el('div', { klasse: 'fortschrittsbalken' }, [
    el('span', { stil: { width: Math.round(Math.max(0, Math.min(1, anteil)) * 100) + '%' } })
  ]);
}

export function sternchip(anzahl) {
  return el('div', { klasse: 'sternchip' }, ['⭐ ', String(anzahl)]);
}

export function karte(kinder) {
  return el('div', { klasse: 'karte' }, kinder);
}

/** Einfacher Ja/Nein-Dialog ohne confirm() (das blockiert auf iOS Töne). */
export function frage(text, jaText = 'Ja', neinText = 'Nein') {
  return new Promise(auf => {
    const huelle = el('div', {
      stil: {
        position: 'fixed', inset: '0', background: 'rgba(37,55,80,.45)',
        display: 'grid', placeItems: 'center', zIndex: '90', padding: '20px'
      }
    });
    const box = el('div', { klasse: 'karte', stil: { maxWidth: '420px', margin: '0' } }, [
      el('p', { text }),
      el('div', { klasse: 'reihe rechts' }, [
        el('button', {
          klasse: 'knopf still', text: neinText,
          onclick: () => { huelle.remove(); auf(false); }
        }),
        el('button', {
          klasse: 'knopf haupt', text: jaText,
          onclick: () => { huelle.remove(); auf(true); }
        })
      ])
    ]);
    huelle.appendChild(box);
    document.body.appendChild(huelle);
  });
}
