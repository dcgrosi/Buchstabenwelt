// Echter Browsertest: Server starten, App laden, durchklicken.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';

const WURZEL = path.resolve(new URL('..', import.meta.url).pathname);
const TYPEN = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.md': 'text/markdown'
};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const datei = path.join(WURZEL, p);
  if (!datei.startsWith(WURZEL) || !fs.existsSync(datei) || fs.statSync(datei).isDirectory()) {
    res.writeHead(404); return res.end('nicht gefunden');
  }
  res.writeHead(200, { 'Content-Type': TYPEN[path.extname(datei)] || 'application/octet-stream' });
  res.end(fs.readFileSync(datei));
});

await new Promise(a => server.listen(8099, a));

const browser = await puppeteer.launch({
  headless: 'new', executablePath: process.env.CHROME || '/opt/google/chrome/chrome',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--allow-file-access-from-files']
});
const seite = await browser.newPage();
await seite.setViewport({ width: 900, height: 1200, isMobile: true, hasTouch: true });

const probleme = [];
seite.on('console', m => { if (m.type() === 'error') probleme.push('Konsole: ' + m.text()); });
seite.on('pageerror', e => probleme.push('Seitenfehler: ' + e.message));
seite.on('requestfailed', r => {
  if (!r.url().includes('fonts.g')) probleme.push('Ladefehler: ' + r.url());
});

const pruef = [];
const ok = (b, t) => { pruef.push([!!b, t]); if (!b) console.log('  ✗ ' + t); };
const warte = (ms) => new Promise(a => setTimeout(a, ms));

async function textVon() { return seite.evaluate(() => document.body.innerText); }
async function klickText(text, tag = 'button') {
  const geklickt = await seite.evaluate((text, tag) => {
    const el = [...document.querySelectorAll(tag)]
      .find(e => (e.innerText || e.textContent || '').trim().includes(text));
    if (!el) return false;
    el.click(); return true;
  }, text, tag);
  await warte(350);
  return geklickt;
}

/* ---------- 1. Laden ---------- */
await seite.goto('http://localhost:8099/index.html', { waitUntil: 'networkidle2' });
await warte(700);
let t = await textVon();
ok(t.includes('Buchstabenwald'), 'Startbildschirm lädt');
ok(t.includes('Neu'), 'Knopf „Neu" vorhanden');

/* ---------- 2. Profil anlegen ---------- */
ok(await klickText('Neu', '.profil'), 'Profil-anlegen geöffnet');
await warte(300);
await seite.type('input[type=text]', 'Lina');
ok(await klickText('Anlegen'), 'Anlegen geklickt');
await warte(800);
t = await textVon();
ok(t.includes('Erzähl mir was') || t.includes('Wie heißt du'), 'Fragebogen startet');

/* ---------- 3. Fragebogen überspringen ---------- */
for (let i = 0; i < 8; i++) {
  const weg = await seite.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim() === '⏭️');
    if (!b) return false; b.click(); return true;
  });
  await warte(250);
  if (!weg) break;
}
await warte(600);
t = await textVon();
ok(t.includes('Lina'), 'Kind-Startbildschirm erreicht');
ok(t.includes('Hören') && t.includes('Schreiben'), 'Übungskacheln vorhanden');

/* ---------- 4. Hörübung ---------- */
ok(await klickText('Hören', '.kachel'), 'Hören geöffnet');
await warte(600);
const hoerAuswahl = await seite.$$('.zeichenkachel');
ok(hoerAuswahl.length >= 2, 'Auswahlkacheln erscheinen (' + hoerAuswahl.length + ')');

// die richtige Kachel finden: Ziel steht in der Überschrift nicht, also alle testen
for (let runde = 0; runde < 5; runde++) {
  const fertig = await seite.evaluate(() => {
    const kacheln = [...document.querySelectorAll('.zeichenkachel')];
    if (!kacheln.length) return true;
    kacheln.forEach(k => k.click());   // eine davon ist richtig
    return false;
  });
  await warte(1400);
  if (fertig) break;
}
t = await textVon();
ok(!t.includes('schiefgelaufen'), 'Hörübung läuft ohne Absturz');

/* ---------- 5. Sterne wurden gespeichert ---------- */
const sterne = await seite.evaluate(async () => {
  const db = await new Promise(a => { const r = indexedDB.open('buchstabenwald', 3); r.onsuccess = () => a(r.result); });
  return new Promise(a => {
    const r = db.transaction('profile').objectStore('profile').getAll();
    r.onsuccess = () => a(r.result[0] ? r.result[0].sterne : -1);
  });
});
ok(sterne > 0, 'Sterne in IndexedDB gespeichert (' + sterne + ')');

/* ---------- 6. Schreibübung ---------- */
await seite.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(e => e.getAttribute('aria-label') === 'Zurück');
  b && b.click();
});
await warte(500);
ok(await klickText('Schreiben', '.kachel'), 'Schreiben geöffnet');
await warte(800);
const leinwand = await seite.$('.leinwand-huelle canvas');
ok(!!leinwand, 'Schreibfeld vorhanden');

const info = await seite.evaluate(() => {
  const h = document.querySelector('.leinwand-huelle');
  const c = h.querySelectorAll('canvas')[1];
  const r = c.getBoundingClientRect();
  return { zeichen: document.querySelector('h2').textContent, striche: h.anzahlStriche,
           x: r.left, y: r.top, w: r.width, h: r.height, fuehrung: h.hatStrichfuehrung };
});
ok(info.w > 50 && info.h > 50, 'Canvas hat Größe (' + Math.round(info.w) + 'x' + Math.round(info.h) + ')');
ok(info.striche >= 1, 'Strichdaten geladen für ' + info.zeichen);

// Alle Striche exakt nachfahren — Koordinaten aus den Strichdaten holen
const erfolg = await seite.evaluate(async () => {
  const h = document.querySelector('.leinwand-huelle');
  const c = h.querySelectorAll('canvas')[1];
  const r = c.getBoundingClientRect();
  const zeichen = document.querySelector('h2').textContent;
  const m = await import('/js/striche.js');
  const striche = m.stricheVon(zeichen);
  if (!striche) return 'keine Strichdaten';
  const seiteL = Math.min(r.width, r.height) * 0.78;
  const ox = r.left + (r.width - seiteL) / 2, oy = r.top + (r.height - seiteL) / 2;
  const pix = p => [ox + p[0] * seiteL, oy + p[1] * seiteL];

  const sende = (typ, x, y) => c.dispatchEvent(new PointerEvent(typ, {
    clientX: x, clientY: y, bubbles: true, pointerId: 1, pointerType: 'touch'
  }));

  for (const s of striche) {
    if (m.istPunkt(s)) {
      const [x, y] = pix(s.punkt);
      sende('pointerdown', x, y); sende('pointerup', x, y);
    } else {
      // dicht abtasten
      const pfad = [];
      for (let i = 0; i < s.length - 1; i++) {
        for (let f = 0; f < 6; f++) {
          pfad.push([s[i][0] + (s[i + 1][0] - s[i][0]) * f / 6,
                     s[i][1] + (s[i + 1][1] - s[i][1]) * f / 6]);
        }
      }
      pfad.push(s[s.length - 1]);
      const [sx, sy] = pix(pfad[0]);
      sende('pointerdown', sx, sy);
      for (const p of pfad.slice(1)) { const [x, y] = pix(p); sende('pointermove', x, y); }
      const [ex, ey] = pix(pfad[pfad.length - 1]);
      sende('pointerup', ex, ey);
    }
    await new Promise(a => setTimeout(a, 30));
  }
  return h.zustand.abgeschlossen ? 'fertig' : 'Strich ' + h.zustand.strichIndex + ' von ' + striche.length;
});
ok(erfolg === 'fertig', 'Buchstabe komplett nachgefahren (' + erfolg + ')');

await warte(1600);


/* ---------- 6b. Wörter / Diktat ---------- */
await seite.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(e => e.getAttribute('aria-label') === 'Zurück');
  b && b.click();
});
await warte(600);
const wortOffen = await klickText('Wörter', '.kachel');
ok(wortOffen, 'Wörter geöffnet');
await warte(700);
const wortErgebnis = await seite.evaluate(async () => {
  const soll = [...document.querySelectorAll('.wortablage .platz')].length;
  if (!soll) return 'keine Ablage';
  for (let schritt = 0; schritt < 20; schritt++) {
    const offen = [...document.querySelectorAll('.wortablage .platz')].filter(p => !p.textContent).length;
    if (!offen) return 'gefüllt';
    [...document.querySelectorAll('.wahl .zeichenkachel')].forEach(k => k.click());
    await new Promise(a => setTimeout(a, 40));
  }
  return 'nicht fertig';
});
ok(wortErgebnis === 'gefüllt', 'Wort komplett gelegt (' + wortErgebnis + ')');
await warte(1800);
t = await textVon();
ok(!t.includes('schiefgelaufen'), 'Wortübung läuft ohne Absturz');

/* ---------- 7. Elternbereich ---------- */
await seite.goto('http://localhost:8099/index.html', { waitUntil: 'networkidle2' });
await warte(700);
await seite.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(e => e.getAttribute('aria-label') === 'Elternbereich');
  b && b.click();
});
await warte(400);
t = await textVon();
ok(t.includes('PIN'), 'PIN-Anlage erscheint');
for (const pass of [0, 1]) {
  for (const z of ['1', '2', '3', '4']) {
    await seite.evaluate(z => {
      const b = [...document.querySelectorAll('.tasten button')].find(e => e.textContent === z);
      b && b.click();
    }, z);
    await warte(80);
  }
  await warte(400);
}
await warte(600);
t = await textVon();
ok(t.includes('Elternbereich') && t.includes('Lina'), 'Elternbereich geöffnet');

ok(await klickText('Öffnen'), 'Kind-Detail geöffnet');
await warte(600);
t = await textVon();
ok(t.includes('Fortschritt') && t.includes('Alle Zeichen'), 'Kind-Detail zeigt Statistik');
ok(t.includes('Fragen noch mal stellen'), 'Fragen-Wiederholung vorhanden');

/* ---------- 8. Tondiagnose ---------- */
ok(await klickText('Ton prüfen'), 'Tondiagnose geöffnet');
await warte(400);
t = await textVon();
ok(t.includes('Sprachausgabe'), 'Tondiagnose zeigt Prüfpunkte');

/* ---------- 9. Offline ---------- */
await seite.goto('http://localhost:8099/index.html', { waitUntil: 'networkidle2' });
await warte(1500); // Service Worker installieren lassen
const swAktiv = await seite.evaluate(async () => {
  const r = await navigator.serviceWorker.getRegistration();
  return !!(r && (r.active || r.installing || r.waiting));
});
ok(swAktiv, 'Service Worker registriert');

await seite.setOfflineMode(true);
await seite.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
await warte(1500);
t = await textVon();
ok(t.includes('Buchstabenwald') && t.includes('Lina'), 'App startet offline');
await seite.setOfflineMode(false);

/* ---------- Ergebnis ---------- */
await browser.close();
server.close();

const fehler = pruef.filter(([b]) => !b);
console.log('\n--- Prüfpunkte ---');
pruef.forEach(([b, t]) => console.log((b ? '✓ ' : '✗ ') + t));
if (probleme.length) {
  console.log('\n--- Meldungen aus dem Browser ---');
  [...new Set(probleme)].forEach(p => console.log('  ! ' + p));
}
console.log(`\n${pruef.length - fehler.length}/${pruef.length} bestanden`);
process.exit(fehler.length || probleme.length ? 1 : 0);
