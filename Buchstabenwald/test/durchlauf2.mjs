// Durchlauf 2: Randfälle, die die ersten Tests nicht berührt haben.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';

const WURZEL = path.resolve(new URL('..', import.meta.url).pathname);
const TYPEN = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css',
                '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  const f = path.join(WURZEL, u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('x'); }
  r.writeHead(200, { 'Content-Type': TYPEN[path.extname(f)] || 'application/octet-stream' });
  r.end(fs.readFileSync(f));
});
await new Promise(a => server.listen(8096, a));

const browser = await puppeteer.launch({
  headless: 'new', executablePath: process.env.CHROME || '/opt/google/chrome/chrome',
  args: ['--no-sandbox', '--disable-setuid-sandbox']
});
const seite = await browser.newPage();
// iPad-Format
await seite.setViewport({ width: 768, height: 1024, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

const fehler = [];
seite.on('pageerror', e => fehler.push('Seitenfehler: ' + e.message));
seite.on('console', m => { if (m.type() === 'error' && !m.text().includes('403')) fehler.push(m.text()); });

const pruef = [];
const ok = (b, t) => pruef.push([!!b, t]);
const warte = ms => new Promise(a => setTimeout(a, ms));
const klick = (text, tag = 'button') => seite.evaluate((text, tag) => {
  const e = [...document.querySelectorAll(tag)].find(x => (x.innerText || '').includes(text));
  if (!e) return false; e.click(); return true;
}, text, tag);

async function profilAnlegen(name) {
  await seite.evaluate(() => document.querySelector('.profil.neu').click());
  await warte(350);
  await seite.type('input[type=text]', name);
  await klick('Anlegen');
  await warte(900);
  for (let i = 0; i < 10; i++) {
    const w = await seite.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim() === '⏭️');
      if (!b) return false; b.click(); return true;
    });
    await warte(180);
    if (!w) break;
  }
  await warte(500);
}

/* ---------- Zwei Profile nebeneinander ---------- */
await seite.goto('http://localhost:8096/index.html', { waitUntil: 'networkidle2' });
await warte(600);
await profilAnlegen('Kind Eins');
await seite.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(e => e.getAttribute('aria-label') === 'Zurück');
  b && b.click();
});
await warte(600);
await profilAnlegen('Kind Zwei');
await seite.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(e => e.getAttribute('aria-label') === 'Zurück');
  b && b.click();
});
await warte(600);
let t = await seite.evaluate(() => document.body.innerText);
ok(t.includes('Kind Eins') && t.includes('Kind Zwei'), 'Zwei Profile nebeneinander');

/* ---------- Fortschritt bleibt getrennt ---------- */
await seite.evaluate(() =>
  [...document.querySelectorAll('.profil')].find(p => p.innerText.includes('Kind Eins')).click());
await warte(700);
await seite.evaluate(() =>
  [...document.querySelectorAll('.kachel')].find(k => k.innerText.includes('Hören')).click());
await warte(700);
for (let i = 0; i < 6; i++) {
  await seite.evaluate(() => {
    const karte = document.querySelector('[data-ziel]');
    if (!karte) return;
    const ziel = karte.getAttribute('data-ziel');
    const k = [...document.querySelectorAll('.zeichenkachel')].find(x => x.textContent.trim() === ziel);
    k && k.click();
  });
  await warte(1250);
}
const getrennt = await seite.evaluate(async () => {
  const db = await new Promise(a => { const r = indexedDB.open('buchstabenwald', 3); r.onsuccess = () => a(r.result); });
  const alle = await new Promise(a => {
    const r = db.transaction('profile').objectStore('profile').getAll();
    r.onsuccess = () => a(r.result);
  });
  const eins = alle.find(p => p.name === 'Kind Eins');
  const zwei = alle.find(p => p.name === 'Kind Zwei');
  return { eins: eins.sterne, zwei: zwei.sterne };
});
ok(getrennt.eins > 0 && getrennt.zwei === 0,
   `Fortschritt getrennt (Eins: ${getrennt.eins} ⭐, Zwei: ${getrennt.zwei} ⭐)`);

/* ---------- Schreiben: viele verschiedene Zeichen, inkl. Umlaute und ß ---------- */
const schreibErgebnis = await seite.evaluate(async () => {
  const m = await import('/js/striche.js');
  const s = await import('/js/schreiben.js');
  const ergebnisse = {};
  for (const zeichen of ['Ä', 'Ö', 'Ü', 'ß', 'S', 'W', 'O', 'K', 'Q', '8']) {
    const feld = s.schreibFeld(zeichen, { stufe: 'normal', groesse: 320 });
    feld.style.width = '320px';
    document.body.appendChild(feld);
    // Layout beruhigen lassen, erst dann messen
    await new Promise(a => requestAnimationFrame(() => requestAnimationFrame(a)));
    feld.aktualisieren();
    const c = feld.querySelectorAll('canvas')[1];
    const r = c.getBoundingClientRect();
    const seiteL = Math.min(r.width, r.height) * 0.78;
    const ox = r.left + (r.width - seiteL) / 2, oy = r.top + (r.height - seiteL) / 2;
    const pix = p => [ox + p[0] * seiteL, oy + p[1] * seiteL];
    const sende = (typ, x, y) => c.dispatchEvent(new PointerEvent(typ,
      { clientX: x, clientY: y, bubbles: true, pointerId: 1, pointerType: 'touch' }));
    for (const strich of m.stricheVon(zeichen)) {
      if (m.istPunkt(strich)) {
        const [x, y] = pix(strich.punkt);
        sende('pointerdown', x, y); sende('pointerup', x, y);
      } else {
        const pfad = [];
        for (let i = 0; i < strich.length - 1; i++)
          for (let f = 0; f < 6; f++)
            pfad.push([strich[i][0] + (strich[i + 1][0] - strich[i][0]) * f / 6,
                       strich[i][1] + (strich[i + 1][1] - strich[i][1]) * f / 6]);
        pfad.push(strich[strich.length - 1]);
        const [sx, sy] = pix(pfad[0]);
        sende('pointerdown', sx, sy);
        for (const p of pfad.slice(1)) { const [x, y] = pix(p); sende('pointermove', x, y); }
        const [ex, ey] = pix(pfad[pfad.length - 1]);
        sende('pointerup', ex, ey);
      }
    }
    ergebnisse[zeichen] = feld.zustand.abgeschlossen
      ? 'fertig'
      : 'Strich ' + feld.zustand.strichIndex + '/' + m.stricheVon(zeichen).length;
    feld.remove();
    // erst aufräumen lassen, dann das nächste Feld
    await new Promise(a => requestAnimationFrame(() => requestAnimationFrame(a)));
  }
  return ergebnisse;
});
const schlechte = Object.entries(schreibErgebnis).filter(([, v]) => v !== 'fertig');
ok(schlechte.length === 0, 'Umlaute, ß und Rundungen schreibbar' +
   (schlechte.length ? ' — Problem bei ' + schlechte.map(([k, v]) => k + ':' + v).join(', ') : ''));

/* ---------- Masken-Rückfall für Lautverbindungen ---------- */
const maske = await seite.evaluate(async () => {
  const s = await import('/js/schreiben.js');
  return new Promise(auf => {
    const feld = s.schreibFeld('SCH', {
      stufe: 'normal', groesse: 320,
      beiFertig: () => auf('fertig'),
      beiHinweis: () => {}
    });
    feld.style.width = '320px';
    document.body.appendChild(feld);
    requestAnimationFrame(() => {
      feld.aktualisieren();
      const hatFuehrung = feld.hatStrichfuehrung;
      const c = feld.querySelectorAll('canvas')[1];
      const r = c.getBoundingClientRect();
      const sende = (typ, x, y) => c.dispatchEvent(new PointerEvent(typ,
        { clientX: x, clientY: y, bubbles: true, pointerId: 1, pointerType: 'touch' }));
      // grob über die ganze Fläche wischen
      sende('pointerdown', r.left + 20, r.top + r.height / 2);
      for (let i = 0; i < 60; i++)
        sende('pointermove', r.left + 20 + i * (r.width - 40) / 60,
              r.top + r.height / 2 + Math.sin(i / 4) * 30);
      sende('pointerup', r.left + r.width - 20, r.top + r.height / 2);
      setTimeout(() => { feld.remove(); auf(hatFuehrung ? 'unerwartet Strichdaten' : 'rueckfall-ok'); }, 300);
    });
  });
});
ok(maske === 'rueckfall-ok' || maske === 'fertig',
   'Lautverbindung SCH stürzt nicht ab, nutzt Rückfall (' + maske + ')');

/* ---------- Schludriges Nachfahren wird abgelehnt, nicht belohnt ---------- */
const schluderig = await seite.evaluate(async () => {
  const s = await import('/js/schreiben.js');
  return new Promise(auf => {
    let fertig = false, hinweise = 0;
    const feld = s.schreibFeld('A', {
      stufe: 'streng', groesse: 320,
      beiFertig: () => { fertig = true; },
      beiHinweis: (h) => { if (!h.ok) hinweise++; }
    });
    feld.style.width = '320px';
    document.body.appendChild(feld);
    requestAnimationFrame(() => {
      feld.aktualisieren();
      const c = feld.querySelectorAll('canvas')[1];
      const r = c.getBoundingClientRect();
      const sende = (typ, x, y) => c.dispatchEvent(new PointerEvent(typ,
        { clientX: x, clientY: y, bubbles: true, pointerId: 1, pointerType: 'touch' }));
      // Kritzel quer über das Feld — soll NICHT als A durchgehen
      sende('pointerdown', r.left + 30, r.top + 30);
      for (let i = 0; i < 40; i++)
        sende('pointermove', r.left + 30 + Math.random() * (r.width - 60),
              r.top + 30 + Math.random() * (r.height - 60));
      sende('pointerup', r.left + r.width - 30, r.top + r.height - 30);
      setTimeout(() => { feld.remove(); auf({ fertig, hinweise }); }, 300);
    });
  });
});
ok(!schluderig.fertig && schluderig.hinweise > 0,
   'Gekritzel wird nicht als richtig gewertet (Hinweise: ' + schluderig.hinweise + ')');

/* ---------- Elternbereich: Zurücksetzen und Sicherung ---------- */
await seite.goto('http://localhost:8096/index.html', { waitUntil: 'networkidle2' });
await warte(700);
await seite.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(e => e.getAttribute('aria-label') === 'Elternbereich');
  b && b.click();
});
await warte(400);
for (let durchgang = 0; durchgang < 2; durchgang++) {
  for (const z of ['9', '9', '9', '9']) {
    await seite.evaluate(z => {
      const b = [...document.querySelectorAll('.tasten button')].find(e => e.textContent === z);
      b && b.click();
    }, z);
    await warte(70);
  }
  await warte(400);
}
await warte(600);
t = await seite.evaluate(() => document.body.innerText);
ok(t.includes('Kinder'), 'Elternbereich mit zwei Kindern');

await seite.evaluate(() => {
  const zeile = [...document.querySelectorAll('.liste li')].find(l => l.innerText.includes('Kind Eins'));
  zeile.querySelector('button').click();
});
await warte(700);
await klick('Fortschritt zurücksetzen');
await warte(300);
await klick('Ja');
await warte(900);
const zurueckgesetzt = await seite.evaluate(async () => {
  const db = await new Promise(a => { const r = indexedDB.open('buchstabenwald', 3); r.onsuccess = () => a(r.result); });
  const alle = await new Promise(a => {
    const r = db.transaction('profile').objectStore('profile').getAll();
    r.onsuccess = () => a(r.result);
  });
  const p = alle.find(x => x.name === 'Kind Eins');
  return { sterne: p.sterne, frei: p.freigeschaltet.length, name: p.name };
});
ok(zurueckgesetzt.sterne === 0 && zurueckgesetzt.frei === 4 && zurueckgesetzt.name === 'Kind Eins',
   'Zurücksetzen leert Fortschritt, behält Profil');

/* ---------- Schnelles Doppeltippen darf nicht doppelt zählen ---------- */
await seite.goto('http://localhost:8096/index.html', { waitUntil: 'networkidle2' });
await warte(700);
await seite.evaluate(() =>
  [...document.querySelectorAll('.profil')].find(p => p.innerText.includes('Kind Zwei')).click());
await warte(700);
await seite.evaluate(() =>
  [...document.querySelectorAll('.kachel')].find(k => k.innerText.includes('Hören')).click());
await warte(700);
await seite.evaluate(() => {
  const ziel = document.querySelector('[data-ziel]').getAttribute('data-ziel');
  const k = [...document.querySelectorAll('.zeichenkachel')].find(x => x.textContent.trim() === ziel);
  for (let i = 0; i < 8; i++) k.click();   // hektisches Kind
});
await warte(1500);
const doppel = await seite.evaluate(async () => {
  const db = await new Promise(a => { const r = indexedDB.open('buchstabenwald', 3); r.onsuccess = () => a(r.result); });
  const alle = await new Promise(a => {
    const r = db.transaction('profile').objectStore('profile').getAll();
    r.onsuccess = () => a(r.result);
  });
  return alle.find(x => x.name === 'Kind Zwei').verlauf.length;
});
ok(doppel === 1, 'Achtfaches Tippen zählt nur einmal (' + doppel + ')');

await browser.close();
server.close();

console.log('--- Durchlauf 2 ---');
pruef.forEach(([b, t]) => console.log((b ? '✓ ' : '✗ ') + t));
if (fehler.length) {
  console.log('\nBrowserfehler:');
  [...new Set(fehler)].forEach(f => console.log('  ! ' + f));
}
const schlecht = pruef.filter(([b]) => !b).length;
console.log(`\n${pruef.length - schlecht}/${pruef.length} bestanden`);
process.exit(schlecht || fehler.length ? 1 : 0);
