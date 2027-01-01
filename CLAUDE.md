# TryHarder

Kalorientracker als installierbare Web-App (PWA) für iOS und Android. Sprache der Oberfläche: Deutsch, per Du.
Reines HTML/CSS/JS ohne Build-Schritt. Der Ordner wird so, wie er ist, statisch über HTTPS gehostet.

## Aufbau
- `index.html` Oberfläche und CSS, `app.js` gesamte Logik
- `foods.js` 140 Durchschnittswerte pro 100 g/ml (Richtwerte) mit Open-Food-Facts-Kategorien
- `sw.js` Offline-Betrieb (erst Netz, dann Cache). Neue Dateien in `FILES` eintragen
- `lib/zxing.js` @zxing/library 0.23.0, Ersatz für `BarcodeDetector` (fehlt auf iOS)

## Daten
- IndexedDB `tryharder`, Store `kv`: `e-JJJJ-MM` (Einträge des Monats), `products`, `goal`
- Nährwerte (`k p c f`) stehen immer pro 100 g/ml, `g` ist die gegessene Menge
- Gespeicherte Daten müssen nach jedem Update lesbar bleiben. Format nie ohne Migration ändern
- Der Speicher hängt an der Internetadresse. Ein Domainwechsel geht nur über „Daten sichern“ und „Daten laden“

## Produktsuche
1. eigene Produkte, 2. Open Food Facts per Barcode, 3. Durchschnitt nach Kategorie oder Name (`alike`), 4. Auswahl durch den Nutzer
- Geschätzte Werte immer als geschätzt kennzeichnen (`est`), nie als echte Produktwerte ausgeben
- Limits: 15 Produktabfragen und 10 Suchen pro Minute. Keine Suche beim Tippen
- Lizenzhinweis auf Open Food Facts (ODbL) nicht entfernen

## Regeln
- Fremde Texte immer mit `esc()` oder `textContent` ausgeben
- Lokal testen: `python3 -m http.server 8000`, dann http://localhost:8000. Die Kamera braucht HTTPS oder localhost
- Auf 360 px Breite sowie hell und dunkel prüfen. iOS nur auf einem echten iPhone abnehmen

## Offen
- Echte Barcodes, CORS der beiden Suchadressen und Live-Scan auf iPhone und Android prüfen
