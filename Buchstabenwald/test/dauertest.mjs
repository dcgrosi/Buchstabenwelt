// Dauertest: lange spielen, Zyklus-Pause, Freischaltungen, Wiederaufnahme.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';

const WURZEL = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  const f = path.join(WURZEL, u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('x'); }
  const typ = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css',
                '.png': 'image/png', '.webmanifest': 'application/manifest+json' }[path.extname(f)];
  r.writeHead(200, typ ? { 'Content-Type': typ } : {});
  r.end(fs.readFileSync(f));
});
await new Promise(a => server.listen(8097, a));

const browser = await puppeteer.launch({
  headless: 'new', executablePath: process.env.CHROME || '/opt/google/chrome/chrome',
  args: ['--no-sandbox', '--disable-setuid-sandbox']
});
const seite = await browser.newPage();
await seite.setViewport({ width: 900, height: 1300, isMobile: true, hasTouch: true });

const fehler = [];
seite.on('pageerror', e => fehler.push(e.message));
seite.on('console', m => { if (m.type() === 'error' && !m.text().includes('403')) fehler.push(m.text()); });

const warte = ms => new Promise(a => setTimeout(a, ms));

await seite.goto('http://localhost:8097/index.html', { waitUntil: 'networkidle2' });
await warte(600);

// Profil anlegen und Fragebogen überspringen
await seite.evaluate(() => document.querySelector('.profil.neu').click());
await warte(300);
await seite.type('input[type=text]', 'Dauer');
await seite.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Anlegen')).click());
await warte(800);
for (let i = 0; i < 10; i++) {
  const w = await seite.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim() === '⏭️');
    if (!b) return false; b.click(); return true;
  });
  await warte(200);
  if (!w) break;
}
await warte(600);

// 80 Runden Hören durchspielen
await seite.evaluate(() =>
  [...document.querySelectorAll('.kachel')].find(k => k.textContent.includes('Hören')).click());
await warte(700);

let pausen = 0;
for (let runde = 0; runde < 80; runde++) {
  const status = await seite.evaluate(() => {
    // Pause? dann weiter
    const weiter = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Weiter'));
    if (weiter) { weiter.click(); return 'pause'; }
    const karte = document.querySelector('[data-ziel]');
    const kacheln = [...document.querySelectorAll('.zeichenkachel')];
    if (!kacheln.length || !karte) return 'leer';
    const ziel = karte.getAttribute('data-ziel');
    const richtige = kacheln.find(k => k.textContent.trim() === ziel);
    // wie ein Kind: meistens richtig, ab und zu daneben
    if (Math.random() < 0.25) {
      const falsch = kacheln.find(k => k !== richtige);
      if (falsch) falsch.click();
    }
    richtige && richtige.click();
    return 'gespielt';
  });
  if (status === 'pause') pausen++;
  await warte(status === 'pause' ? 700 : 1250);
}

const stand = await seite.evaluate(async () => {
  const db = await new Promise(a => { const r = indexedDB.open('buchstabenwald', 3); r.onsuccess = () => a(r.result); });
  const p = await new Promise(a => {
    const r = db.transaction('profile').objectStore('profile').getAll();
    r.onsuccess = () => a(r.result.find(x => x.name === 'Dauer'));
  });
  return {
    sterne: p.sterne,
    frei: p.freigeschaltet.length,
    gemeistert: Object.values(p.zeichen).filter(z => z.gemeistert).length,
    verlauf: p.verlauf.length,
    text: document.body.innerText.slice(0, 120)
  };
});

// Neu laden: bleibt der Stand erhalten?
await seite.goto('http://localhost:8097/index.html', { waitUntil: 'networkidle2' });
await warte(900);
const nachNeuladen = await seite.evaluate(() => document.body.innerText);

await browser.close();
server.close();

const pruef = [
  [stand.verlauf >= 60, 'mindestens 60 Aufgaben verbucht (' + stand.verlauf + ')'],
  [stand.sterne > 40, 'Sterne wachsen (' + stand.sterne + ')'],
  [stand.gemeistert >= 3, 'Zeichen gemeistert (' + stand.gemeistert + ')'],
  [stand.frei > 4, 'neue Zeichen freigeschaltet (' + stand.frei + ')'],
  [pausen >= 2, 'Zyklus-Pause erschien (' + pausen + 'x)'],
  [!/schiefgelaufen|Hinweis:/.test(stand.text), 'kein Fehlerbalken am Ende'],
  [nachNeuladen.includes('Dauer') && nachNeuladen.includes('⭐'), 'Stand nach Neuladen erhalten'],
  [fehler.length === 0, 'keine Browserfehler (' + fehler.slice(0, 2).join(' | ') + ')']
];

pruef.forEach(([b, t]) => console.log((b ? '✓ ' : '✗ ') + t));
const schlecht = pruef.filter(([b]) => !b).length;
console.log(`\n${pruef.length - schlecht}/${pruef.length} bestanden`);
process.exit(schlecht ? 1 : 0);
