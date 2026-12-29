import { STRICHE, strichPruefen, hatStriche, istPunkt, laenge } from '../js/striche.js';
import { ALLE_ZEICHEN } from '../js/data.js';
import { profilAufraeumen, ergebnisBuchen, naechstesZeichen, auswahlBauen, statistik, diktatWoerter } from '../js/logik.js';
import { neuesProfil } from './fake-profil.mjs';

let fehler = 0;
const ok = (b, t) => { if (!b) { console.log('FEHL: ' + t); fehler++; } };

/* --- 1. Alle Zeichen der App haben Strichdaten oder fallen sauber zurück --- */
const ohne = ALLE_ZEICHEN.map(b => b.z).filter(z => z.length === 1 && !hatStriche(z));
ok(ohne.length === 0, 'Einzelzeichen ohne Striche: ' + ohne.join(','));

/* --- 2. Strichdefinitionen sind wohlgeformt --- */
for (const [z, striche] of Object.entries(STRICHE)) {
  ok(Array.isArray(striche) && striche.length > 0, z + ' hat Striche');
  striche.forEach((s, i) => {
    if (istPunkt(s)) {
      ok(s.punkt.length === 2 && s.punkt.every(n => n >= 0 && n <= 1), `${z} Punkt ${i} im Bereich`);
    } else {
      ok(Array.isArray(s) && s.length >= 2, `${z} Strich ${i} hat >=2 Punkte`);
      ok(s.every(p => Array.isArray(p) && p.length === 2 && isFinite(p[0]) && isFinite(p[1])),
         `${z} Strich ${i} nur gültige Punkte`);
      ok(s.every(p => p[0] >= -0.05 && p[0] <= 1.05 && p[1] >= -0.05 && p[1] <= 1.05),
         `${z} Strich ${i} im Bereich 0..1`);
      ok(laenge(s) > 0.03, `${z} Strich ${i} nicht entartet`);
    }
  });
}

/* --- 3. Bewertung: exakt nachgefahren = richtig --- */
function verdichten(pfad, n = 40) {
  const raus = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (pfad.length - 1);
    const a = pfad[Math.floor(t)], b = pfad[Math.min(pfad.length - 1, Math.ceil(t))];
    const f = t - Math.floor(t);
    raus.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return raus;
}
function zittern(pfad, staerke) {
  return pfad.map(p => [p[0] + (Math.random() - 0.5) * staerke, p[1] + (Math.random() - 0.5) * staerke]);
}

for (const stufe of ['locker', 'normal', 'streng']) {
  let gut = 0, gesamt = 0;
  for (const [z, striche] of Object.entries(STRICHE)) {
    for (const s of striche) {
      gesamt++;
      const gezeichnet = istPunkt(s) ? [s.punkt] : verdichten(s);
      const r = strichPruefen(s, gezeichnet, stufe);
      if (r.ok) gut++;
      else console.log(`  ${stufe}: ${z} nicht erkannt (${r.grund})`, r.werte);
    }
  }
  ok(gut === gesamt, `${stufe}: perfekte Nachfahrt akzeptiert (${gut}/${gesamt})`);
}

/* --- 4. Rückwärts wird erkannt --- */
let rueck = 0, rueckGesamt = 0;
for (const [, striche] of Object.entries(STRICHE)) {
  for (const s of striche) {
    if (istPunkt(s)) continue;
    rueckGesamt++;
    const r = strichPruefen(s, verdichten([...s].reverse()), 'normal');
    if (!r.ok) rueck++;
  }
}
ok(rueck === rueckGesamt, `Rückwärts abgelehnt (${rueck}/${rueckGesamt})`);

/* --- 5. Leichtes Zittern wird bei „locker" toleriert --- */
let zit = 0, zitGesamt = 0;
for (const [, striche] of Object.entries(STRICHE)) {
  for (const s of striche) {
    if (istPunkt(s)) continue;
    zitGesamt++;
    if (strichPruefen(s, zittern(verdichten(s), 0.05), 'locker').ok) zit++;
  }
}
ok(zit / zitGesamt > 0.9, `Zittern bei locker toleriert (${zit}/${zitGesamt})`);

/* --- 6. Lernlogik --- */
const p = profilAufraeumen(neuesProfil('Test'));
ok(p.freigeschaltet.length === 4, 'Startzeichen freigeschaltet');
const z = naechstesZeichen(p);
ok(p.freigeschaltet.includes(z), 'nächstes Zeichen ist freigeschaltet');
ok(auswahlBauen(p, z, 4).includes(z), 'Auswahl enthält richtiges Zeichen');

for (let i = 0; i < 6; i++) ergebnisBuchen(p, 'M', true);
ok(p.zeichen['M'].gemeistert, 'M nach 6x richtig gemeistert');
ok(p.freigeschaltet.length === 5, 'neues Zeichen freigeschaltet');
ok(p.sterne >= 9, 'Sterne vergeben: ' + p.sterne);

const s = statistik(p);
ok(s.gemeistert === 1 && s.quote === 100, 'Statistik stimmt');
ok(Array.isArray(diktatWoerter(p)), 'Diktatwörter liefern Liste');

console.log(fehler === 0 ? '\n✅ Alle Tests bestanden' : `\n❌ ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);
