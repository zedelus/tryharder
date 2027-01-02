# TryHarder

Kalorientracker als installierbare Web-App (PWA) für iOS und Android. Sprache der Oberfläche: Deutsch, per Du.
Reines HTML/CSS/JS ohne Build-Schritt. Der Ordner wird so, wie er ist, statisch über HTTPS gehostet.

## Aufbau
- `index.html` Oberfläche und CSS, `app.js` gesamte Logik
- `foods.js` 140 Durchschnittswerte pro 100 g/ml (Richtwerte) mit Open-Food-Facts-Kategorien
- `plants.js` Obst- und Gemüsesorten und ihre Erkennung in Namen und Zutatenlisten (`PLANT`)
- `sw.js` Offline-Betrieb (erst Netz, dann Cache). Neue Dateien in `FILES` eintragen
- `label.js` liest die Nährwerttabelle aus einem Foto, komplett auf dem Gerät
- `lib/tesseract/` tesseract.js 7.0.0, Kern 7.0.0 (SIMD, LSTM) und deutsches Modell, zusammen 5 MB. Wird erst beim ersten Foto gestartet
- `lib/zxing.js` @zxing/library 0.23.0, Ersatz für `BarcodeDetector` (fehlt auf iOS)

## Daten
- IndexedDB `tryharder`, Store `kv`: `e-JJJJ-MM` (Einträge des Monats), `products`, `goal`, `star`, `mixes`, `weight`, `og`
- `weight`: `[{date,kg}]`, ein Wert pro Tag. Trend erst ab 4 Werten über 14 Tage
- Hinzufügen-Dialog (`own`): zuerst, was in der Rubrik oft vorkommt. „+“ (`quick`) trägt sofort die letzte Menge ein
- Portionen: `PORTIONS` in `foods.js` (Haushaltsmaße, Richtwerte), am Produkt `ps` (Packung und eigene), am Eintrag `por` `{n,t,g}` nur zur Anzeige. Gerechnet wird immer mit `g`
- Obst und Gemüse (in den Einstellungen, ab Werk aus): Ziel 30 verschiedene Sorten von Montag bis Sonntag, jede zählt einmal. `og` `{on,add:[{id,date,name}]}`, `add` ist von Hand nachgetragen. Am Eintrag und Produkt ist `og` die Liste der Sorten: fehlt sie, entscheidet der Name (`ogOf`), `[]` heißt ausdrücklich keins. `zl` am Produkt: Sorten laut Zutatenliste, nur bei Mischungen direkt übernommen, sonst als Vorschlag
- `mixes`: eigene Mahlzeiten mit Zutaten (Menge und Werte pro 100 g). Eingetragen wird eine normale Zeile (`blend`), spätere Änderungen an der Mahlzeit ändern alte Einträge nicht. Liegt `mixd` offen, macht der Hinzufügen-Dialog aus der Auswahl eine Zutat (`into`)
- `meal` ist die Nummer in `MEALS` (4 = Supplemente). Reihenfolge nie ändern, neue Rubriken nur anhängen
- `pc`: Kapseln und Tabletten in Stück, ohne Nährwerte, zählen in der Tagesübersicht nicht mit
- Stern (`won`): alle vier Ziele mindestens erreicht oder nur der in den Einstellungen gewählte Wert (`star`). Vergangene Tage werden am heutigen Ziel gemessen
- Nährwerte (`k p c f`) stehen immer pro 100 g/ml, `g` ist die gegessene Menge
- Freiwillig, auch pro 100 g: `sat sug fib salt`. Fehlen sie oder sind sie `null`, heißt das unbekannt, nie 0. `tried` heißt: schon bei Open Food Facts nachgefragt
- Durchschnittswerte in `foods.js` haben diese vier Werte auch. `avgX` ergänzt damit ältere geschätzte Einträge nur in der Anzeige
- Tagesübersicht (`detail`): Summen mit Lücken als „mind.“ zeigen. Farben `--cp --cc --cf` sind auf Farbfehlsichtigkeit geprüft
- Gespeicherte Daten müssen nach jedem Update lesbar bleiben. Format nie ohne Migration ändern
- Der Speicher hängt an der Internetadresse. Ein Domainwechsel geht nur über „Daten sichern“ und „Daten laden“

## Produktsuche
1. eigene Produkte, 2. Open Food Facts per Barcode, 3. Durchschnitt nach Kategorie oder Name (`alike`), 4. Auswahl durch den Nutzer
- CORS ist bei der Produktabfrage und beiden Suchadressen offen (im Browser geprüft am 01.01.2027)
- Namenssuche: zuerst `search.openfoodfacts.org`, ohne brauchbare Treffer `cgi/search.pl`. Nur die zweite findet Marke plus Produkt, antwortet aber manchmal mit 503 (dann ein zweiter Versuch)
- `quantity` in `FL` behalten: Ohne das Feld fehlen neben `nutriments` Menge und Einheit (ml)
- Fehlt die Einheit, entscheidet `liquid` nach Kategorie oder Name über ml
- Nährwertfoto: füllt nur das Formular. Makros nur übernehmen, wenn sie rechnerisch zu den kcal passen, sonst Feld leer lassen. Leer ist besser als falsch
- Mehrere Sorten auf einer Packung (`sorts` in `label.js`, ab drei ähnlichen kcal-Spalten): jede Spalte einzeln lesen und den Nutzer an den kcal wählen lassen, nie selbst eine Sorte raten. Erprobt an nur einer Dose (Bodylab Whey)
- Geschätzte Werte immer als geschätzt kennzeichnen (`est`), nie als echte Produktwerte ausgeben
- Limits: 15 Produktabfragen und 10 Suchen pro Minute. Keine Suche beim Tippen
- Lizenzhinweis auf Open Food Facts (ODbL) steht in den Einstellungen, nicht entfernen

## Regeln
- Fremde Texte immer mit `esc()` oder `textContent` ausgeben
- Lokal testen: `python3 -m http.server 8000`, dann http://localhost:8000. Die Kamera braucht HTTPS oder localhost
- Auf 360 px Breite sowie hell und dunkel prüfen. iOS nur auf einem echten iPhone abnehmen

## Nicht gewünscht
- Erinnerung an „Daten sichern“ (vom Nutzer abgelehnt)

## Offen
- Nährwertfoto auf echten Handys prüfen: Tempo und Trefferquote (am PC 25 echte Packungsfotos: 13 vollständig gelesen, 1 davon falsch; von den freiwilligen Werten 22 von 23 ausgefüllten richtig)
- Live-Scan auf echtem iPhone und Android-Handy prüfen (am PC mit simulierter Kamera und ZXing geprüft)
