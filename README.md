# Matteo – Essensplaner

Eine Online-App fürs Handy (läuft im Browser, nichts zu installieren): Kalorien & Makros, Rezepte mit Fotos, Wochenplan, Einkaufsliste, Angebote, KI-Coach und Rezept-Import aus Instagram/TikTok-Links oder Videos.

## Beim ersten Start

Ein kurzer Fragebogen: Ziel (abnehmen, zunehmen, Muskeln, halten, gesünder essen, mehr Energie), Alter, Größe, Gewicht, Zielgewicht und Tempo, Aktivität, Ernährungsform, was du gern isst, was du nicht magst und worauf du verzichtest. Daraus berechnet Matteo (mit KI, sonst per Formel) Kalorien, Eiweiß, Kohlenhydrate, Fett und Wasser – plus persönliche Tipps. Alles lässt sich später unter **Profil** ändern.

## Einrichten

1. Seite in **Safari** auf dem iPhone öffnen. Optional: Teilen → **„Zum Home-Bildschirm“** – das legt nur ein Symbol (Lesezeichen) an, es wird nichts heruntergeladen.
2. In der App unter **Mehr → Einstellungen** einen kostenlosen **Gemini-API-Schlüssel** eintragen (aistudio.google.com → „Get API key“). Der Schlüssel bleibt nur auf deinem Gerät.

## Einkaufsliste → Apple Erinnerungen

Unter **Einstellungen → Apple Erinnerungen** steht, wie du einmalig den Kurzbefehl „Matteo Einkauf“ anlegst. Danach gehen neue Artikel (automatisch oder per Knopf) in die Erinnerungen-Liste „Einkaufsliste“. Dabei öffnet sich kurz die Kurzbefehle-App – Apple lässt Webseiten nicht direkt in Erinnerungen schreiben.

## Erinnerungen (Kalender)

Unter **Einstellungen → Erinnerungen** erstellt Matteo eine Kalenderdatei mit wiederkehrenden Terminen und Hinweisen: Essen eintragen (eigene Uhrzeiten), Wasser trinken, Wiegen (montags), Wochenplan & Einkauf (sonntags). **„Wochenplan in den Kalender“** (auch im Plan) trägt die geplanten Gerichte der nächsten 7 Tage ein, mit Hinweis 30 Minuten vorher. Ohne Server kann eine Web-App keine eigenen Push-Mitteilungen schicken – deshalb Kalender oder, als Alternative, eine Kurzbefehle-Automation („Tageszeit“ → „Mitteilung anzeigen“).

## Rezepte aus Instagram / TikTok

- **Link (empfohlen):** Beim Video auf Teilen → „Link kopieren“ und zu Matteo wechseln. Unten erscheint „Rezept-Link kopiert? Einfügen“. Die KI liest den Beitrag (bei TikTok auch die Caption), erstellt das Rezept mit Zutaten, Schritten und Nährwerten und **speichert es sofort**. Danach Personenzahl einstellen.
- **Teilen-Menü:** Mit dem Kurzbefehl „Zu Matteo“ (Anleitung in den Einstellungen) steht Matteo direkt im Teilen-Menü. Er öffnet Matteo in Safari; das Home-Bildschirm-Symbol hat bei iOS einen getrennten Speicher.
- **Video:** Video in Fotos speichern, in Matteo unter „Aus Video“ auswählen – die KI schaut sich das ganze Video an.

## Rezepte

Unter **Rezepte → Alle Rezepte** – live aus dem Internet, mit Suche und Filtern nach Kategorie, Land und „Passt zu mir“:

| Quelle | Umfang | Schlüssel | Nährwerte |
|---|---|---|---|
| [Wikibooks-Kochbuch](https://de.wikibooks.org/wiki/Kochbuch) | mehrere hundert deutsche Rezepte (CC BY-SA) | keiner | aus den Zutaten geschätzt bzw. KI |
| [TheMealDB](https://www.themealdb.com) | mehrere hundert internationale Rezepte mit Foto | keiner | aus den Zutaten geschätzt bzw. KI |
| [DummyJSON](https://dummyjson.com/docs/recipes) | 50 Rezepte mit Foto | keiner | Kalorien laut Quelle |
| [Spoonacular](https://spoonacular.com/food-api) | über 5.000 Rezepte mit Foto | gratis, in den Einstellungen | laut Spoonacular |
| Ganzes Web (KI-Suche) | Chefkoch, Lecker, Eatsmarter & Co. | Gemini | von der Seite bzw. KI |

Jedes Rezept zeigt Foto, Zutaten, Schritt-für-Schritt-Anleitung, Nährwerte pro Portion und lässt sich auf deine Personenzahl umrechnen (auch ohne KI: Cups, Ounces und Pounds werden in Gramm/ml umgerechnet). Mit KI erscheinen englische Rezepte auf Deutsch. Rezepte von Webseiten gehören den jeweiligen Seiten und sind nur zum privaten Kochen mit Quellenlink gedacht.

Jedes eigene Rezept bekommt automatisch ein echtes Foto (TheMealDB, Openverse, Wikimedia Commons, optional Pexels mit Gratis-Schlüssel). Im Rezept unter **„Foto ändern“** kannst du ein anderes wählen, per KI auf Chefkoch & Co. suchen oder ein eigenes Foto machen.

## Kalorien tracken & Barcode

Über **+ → Barcode scannen** (oder beim Eintragen den Tab „Scannen“) die Kamera auf den Strichcode halten. Matteo holt Nährwerte aus [Open Food Facts](https://world.openfoodfacts.org); Menge wählen, fertig. Klappt die Kamera nicht, geht auch ein Foto vom Barcode.

## Daten

Fotos werden nur online angezeigt, nicht aufs Handy geladen. Auf dem Gerät bleiben nur deine eigenen Angaben als Text (Profil, Plan, gespeicherte Rezepte – wenige KB) und Fotos, die du selbst aufnimmst. Schlüssel (Gemini, Spoonacular, Pexels) bleiben nur auf deinem Gerät. Unter **Einstellungen → Sicherung** kannst du ein Backup exportieren und wieder importieren.

Datenquellen: Wikibooks-Kochbuch (CC BY-SA), TheMealDB, DummyJSON, Spoonacular (optional), [Open Food Facts](https://world.openfoodfacts.org) (Lebensmittel & Barcodes, ODbL), Google Gemini (KI). Barcode-Scanner: html5-qrcode (Apache-2.0).

## Video-Helfer für TikTok & Instagram (kostenlos)

Browser dürfen TikTok- und Instagram-Seiten nicht auslesen, und Gemini kann TikTok-Links nicht selbst ansehen.
Deshalb gibt es einen kleinen Helfer (`helfer/worker.js`), der als **Cloudflare Worker** im eigenen, kostenlosen
Cloudflare-Konto läuft (Gratis-Tarif: 100.000 Aufrufe pro Tag). Er

1. öffnet den geteilten Link (auch Kurzlinks wie `vm.tiktok.com/…`),
2. holt Beschreibung, Titelbild und die Videodatei (bei TikTok notfalls über den öffentlichen Dienst tikwm.com),
3. lädt das Video mit dem Gemini-Schlüssel der App direkt zu Gemini hoch.

Die App lässt die KI dann Bild und Ton des Videos auswerten. Der Helfer speichert nichts und nimmt nur Anfragen
von der Matteo-Adresse an.

**Einrichten:** In Matteo unter *Einstellungen → Rezepte aus Instagram & TikTok → Video-Helfer* der Anleitung folgen:
Worker „matteo-helfer“ mit der Hello-World-Vorlage anlegen, Code per „Code kopieren“ einfügen, bereitstellen,
Adresse (`…workers.dev`) in Matteo eintragen.

Instagram zeigt viele Beiträge nur angemeldet – dann nutzt Matteo die Beschreibung oder fällt auf den bisherigen Weg zurück.

### Matteo mit anderen teilen (ohne Einrichtung für die Eingeladenen)

Wer den Helfer eingerichtet hat, kann andere einladen. Dazu im Cloudflare-Worker unter
*Einstellungen → Variablen und Geheimnisse* zwei **Geheimnisse** anlegen:

| Name | Wert |
|---|---|
| `GEMINI_KEY` | der eigene Gemini-Schlüssel (am besten aus einem Google-Projekt **ohne** Zahlungsart) |
| `ZUGANGSCODE` | ein frei gewähltes Wort |

Dann in Matteo unter *Einstellungen → Matteo mit anderen teilen* den Zugangscode eintragen und den
**Einladungslink** teilen (`…/matteo/?h=<helfer>&c=<code>`). Wer ihn öffnet, nutzt KI und Video-Import
sofort über den Helfer – ohne eigenes Konto oder eigenen Schlüssel. Alle teilen sich dabei das
Gratis-Kontingent des Schlüssels. Der Helfer leitet nur die nötigen Gemini-Aufrufe weiter
(Modelle, generateContent, Datei-Upload) und nur mit gültigem Zugangscode. Wer ausgeladen werden soll:
`ZUGANGSCODE` ändern – alte Links gelten dann nicht mehr.

Der Code im Link ist kein starkes Passwort: Wer den Link hat, kann ihn weitergeben.
