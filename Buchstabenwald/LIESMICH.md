# Buchstabenwald

Deutsche Lese- und Schreib-Lernapp für Tablets. Läuft komplett offline im Browser,
alle Daten bleiben auf dem Gerät (IndexedDB).

## Auf Netlify veröffentlichen
Diesen Ordner als Site hochladen (Drag & Drop auf netlify.com/drop oder per Git).
Kein Build nötig — es sind reine statische Dateien.

## Auf dem Tablet installieren
- **iPad:** Seite in Safari öffnen → Teilen → „Zum Home-Bildschirm"
- **Android:** Seite in Chrome öffnen → Menü → „App installieren"

Beim ersten Öffnen lädt der Service Worker alles in den Cache; danach läuft die App
auch ohne Internet. Neue Versionen werden automatisch übernommen — niemand muss
etwas bestätigen.

## Aufbau
| Datei | Inhalt |
|---|---|
| `js/data.js` | Buchstaben, Lautverbindungen, Wortlisten, Belohnungen |
| `js/db.js` | Speicherung (IndexedDB), Profile, Aufnahmen |
| `js/logik.js` | Sterne, Meisterung, Freischaltung, 20er-Zyklus |
| `js/striche.js` | Strichführung aller Zeichen + Bewertung |
| `js/schreiben.js` | Nachfahren auf dem Canvas |
| `js/audio.js` | Sprachausgabe inkl. Tonfreigabe für iOS |
| `js/aufnahme.js` | Mikrofon, Spracherkennung als Schreibvorschlag |
| `js/fragen.js` | Gesprochener Fragebogen nach dem Anlegen |
| `js/kind.js` | Hören, Schreiben, Wörter, Belohnungen |
| `js/eltern.js` | PIN-Bereich, Statistik, Steuerung, Tondiagnose |
| `js/ui.js` | Bausteine für die Oberfläche |
| `js/app.js` | Navigation, Profile, Service Worker |

## Elternbereich
Schloss-Symbol oben rechts auf dem Startbildschirm. Der PIN wird beim ersten
Aufruf festgelegt. **PIN vergessen?** In den Browsereinstellungen die Websitedaten
löschen — damit ist allerdings auch der Fortschritt weg. Darum vorher über
„Daten sichern" eine Sicherungsdatei ablegen.

Im Elternbereich einstellbar:
- Wortstufe (Vorschule / Klasse 1–2 / Klasse 3–4)
- Bewertung beim Schreiben (locker / normal / streng)
- Zeichen vorzeitig freischalten (gesperrtes Zeichen antippen)
- Eigene Wörter aus dem Fragebogen anhören, Schreibweise korrigieren, freigeben
- Fragebogen erneut stellen, Ton prüfen, Fortschritt zurücksetzen

## Wie gelernt wird
- Vier Zeichen sind zu Beginn offen. Wer ein Zeichen sicher kann
  (5× richtig, zuletzt mindestens 75 % Treffer), meistert es — dann wird
  automatisch das nächste freigeschaltet.
- Bewertet werden nur die **letzten acht** Versuche. Frühe Fehler blockieren
  also nichts dauerhaft.
- Nach 20 Aufgaben kommt eine Pause mit Belohnung. Weitermachen ist freiwillig.
- Diktatwörter bestehen ausschließlich aus Zeichen, die das Kind schon kennt.

## Ton
Auf dem iPad muss der Ton einmal durch Antippen freigegeben werden — das passiert
beim ersten Tippen automatisch. Prüfen lässt sich das über
Elternbereich → Kind → „Ton prüfen".
Eigene Aufnahmen: siehe `audio/LIESMICH.txt`.

## Tests
Im Ordner `test/` liegen die Prüfläufe (brauchen Node und Chrome):
```
node test/test-logik.mjs      # Strichführung und Lernlogik
node test/browsertest.mjs     # kompletter Durchlauf im Browser
node test/dauertest.mjs       # 80 Runden am Stück
node test/durchlauf2.mjs      # zwei Profile, Umlaute, Gekritzel, Zurücksetzen
```
Stand der letzten Prüfung: 4/4 Läufe grün (28 + 8 + 8 Prüfpunkte plus Strichtests).
