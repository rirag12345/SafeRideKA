# SafeRideKA

Eine TypeScript- und React-Leaflet-Anwendung zur Fahrradnavigation in Karlsruhe. Routen werden
über den offenen OSRM-Fahrradserver von OpenStreetMap Deutschland berechnet und
anhand lokaler GeoJSON-Unfallstellen eingefärbt.

## Start

Kopieren Sie die Vorlage `.env.sample` nach `.env` und passen Sie bei Bedarf Host,
Port, SQLite-Pfad, erlaubte Origins und externe Dienst-URLs dort an.

```bash
cp .env.sample .env
npm install
npm run dev
```

Typen separat prüfen:

```bash
npm run typecheck
```

Der Befehl startet parallel die Vite-Webanwendung und die SQLite-API. Die
Anwendung ist unter der von Vite angezeigten URL erreichbar. Für einen
Produktionsbuild und den anschließenden Start:

```bash
npm run build
npm start
```

Die Produktionsanwendung läuft standardmäßig unter `http://127.0.0.1:3001`.

Laufen Frontend und API unter verschiedenen Origins, werden beide Werte in `.env`
gesetzt:

```env
VITE_API_BASE_URL=https://api.example.de
CORS_ORIGINS=https://app.example.de
```

`CORS_ORIGINS` akzeptiert mehrere Origins als komma-getrennte Liste. Requests ohne
`Origin`-Header bleiben möglich. Bei gemeinsam ausgeliefertem Frontend und API
bleibt `VITE_API_BASE_URL` leer.

## Funktionen

- Karlsruhe als initialer Kartenbereich
- Adresssuche über Nominatim
- Start- und Zielauswahl direkt auf der Karte
- Fahrradrouting über `routing.openstreetmap.de/routed-bike`
- Unfallpunkte als zuschaltbare Leaflet-Layer
- Segmentweise Routenfarbe abhängig von Unfällen im Umkreis von 70 Metern
- Responsive Darstellung für Desktop und Mobilgeräte

## Architektur

Die Anwendung bleibt ein kleiner Monolith mit klaren Zuständigkeiten:
`src/components` stellt die Oberfläche und Leaflet-Karte dar,
`src/hooks/useRoutePlanner.ts` koordiniert Auswahl, Ladezustände und Routen,
`src/lib` kapselt externe Requests und die Routenanalyse. `shared` enthält
die gemeinsamen Datentypen, die GeoJSON-Unfallvalidierung und reine
Polygongeometrie, ohne React-, Leaflet- oder Node-Abhängigkeiten.

`server/app.ts` erzeugt die HTTP-Anwendung ohne Serverstart; `server/index.ts`
übernimmt Start und Shutdown. `server/database.ts` ist die einzige Stelle für
Schema, Index, Demo-Seeding und transaktionalen Datenersatz. API und Import
nutzen dieselben Datenverträge und dieselbe Persistenzlogik. Konfiguration wird
bedarfsgerecht gelesen: Der Import benötigt nur `SQLITE_PATH`, Vite nur
`API_PROXY_TARGET`; die Serverparameter werden erst beim API-Start verlangt.

Neue Routenanfragen brechen vorherige ab. Nur die aktuelle Anfrage darf Route,
aufgelöste Adressen und Ladezustand aktualisieren; während der Neuberechnung
wird die alte Route ausgeblendet. Fehler beim Laden der Unfalldaten oder
Stadtgrenze bleiben unabhängig von Routingfehlern sichtbar. Solange Unfalldaten
fehlen, bleibt die Route grau und zeigt keine vermeintliche Null-Unfall-Bewertung.
Die Farbansicht bewertet die berechnete Fahrradroute; sie optimiert nicht selbst
nach Unfallrisiko und garantiert keine sichere Strecke.

Regressionsprüfungen für Datenvertrag, Transaktionen, API und Geometrie:

```bash
npm test
```

## Unfalldaten

Beim ersten Start werden die **Demonstrationsdaten** aus
`public/data/karlsruhe-accidents.geojson` in `data/saferide-ka.sqlite`
importiert. Der API-Endpunkt `/api/accidents` liefert sie als
GeoJSON-FeatureCollection aus.

Die jährlichen Quelldateien können unter `data/<Jahr>/` als CSV oder TXT
abgelegt und mit folgendem Befehl importiert werden:

```bash
npm run import:accidents
```

Der Import verwendet ein Semikolon als Trennzeichen und deutsche Dezimalkommas,
filtert auf Karlsruhe (`ULAND=08`, `UREGBEZ=2`, `UKREIS=12`,
`UGEMEINDE=000`), die Polygonkante aus `public/data/karlsruhe.geojson` sowie
Fahrradunfälle (`IstRad=1`). Bestehende Einträge werden erst nach erfolgreicher
Prüfung der Quelldateien atomar ersetzt. Die Daten bleiben als Tabellenfelder
bzw. JSON in SQLite gespeichert; GeoJSON wird erst über die API erzeugt.

SQLite besitzt keinen eigenen JSON-Spaltentyp. Die Felder `properties_json`
und `geometry_json` werden deshalb als `TEXT` gespeichert. `CHECK
(json_valid(...))` verhindert ungültiges JSON; Abfragen können die SQLite-
JSON-Funktionen wie `json_extract` verwenden. Für fachlich belastbare Ergebnisse
muss die Tabelle mit verifizierten Daten gefüllt werden. Ein Feature besitzt
Point-Geometrie und folgende Properties:

```json
{
	"id": "eindeutige-id",
	"count": 3,
	"year": 2025,
	"category": "Radverkehr",
	"street": "Straßenname"
}
```

Der Wert `count` gibt die Anzahl der Unfälle am Standort an. Die Farben und
Zusammenfassungen werden direkt daraus berechnet.

## Externe Dienste

Kacheln stammen von OpenStreetMap, Adressen werden über Nominatim gesucht und
Routen über den öffentlichen Fahrrad-OSRM-Endpunkt berechnet. Eine produktive
Veröffentlichung benötigt geeignete Nutzungsbedingungen, Rate-Limiting, Caching
und gegebenenfalls eigene oder vertraglich abgesicherte Dienste.
