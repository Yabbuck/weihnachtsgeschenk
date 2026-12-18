# Ein Weihnachtsgeschenk für dich

## Lokal ausprobieren

Im Projektordner mit Node.js (ab Version 18) und Python 3 ausführen.

```powershell
npm.cmd ci
npm.cmd run demo
python -m http.server 8174 --bind 127.0.0.1 --directory privat/demo/website
```

Einen der beiden Links aus `privat/demo/testlinks.txt` vollständig in Edge, Chrome oder Firefox öffnen. Die Seite begrüßt Mila oder Jörg. Nach „Geschenk öffnen“ erscheint der fiktive Gutscheincode. „Code kopieren“ übernimmt ihn in die Zwischenablage. „Gutschein einlösen“ öffnet die Seite von Effektiv Spenden in einem neuen Tab. Die Democodes sind nicht einlösbar. Für die Mobilansicht die Geräteemulation im Browser verwenden. Ein Handy kann über diese Loopback-Links nur auf einen Server zugreifen, der auf dem Handy selbst läuft. Die späteren QR-Codes für Handys verwenden die endgültige HTTPS-Adresse. [Web Crypto und sichere Kontexte](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts)

## Feste Links und Druckkarten

```powershell
npm.cmd run gutschein -- --reserve 10
```

Der Befehl erzeugt die nummerierten Karten 01 bis 10 oder verwendet bereits vorhandene Karten wieder. Öffne `privat/druckkarten/druckbogen.html` zum Drucken. Die einzelnen PNG-Dateien und vollständigen Links liegen in den nummerierten Unterordnern. Hebe `privat/druckkarten/` auf, denn die darin enthaltenen Links werden zum späteren Aktualisieren gebraucht. Der Link und die Druckkarte geben Zugang zu allen zukünftigen Inhalten dieser Karte.

## Inhalt einer bestehenden Karte ändern

```powershell
npm.cmd run gutschein -- --slot "01" --name "Vorname" --code "GUTSCHEINCODE"
npm.cmd run gutschein -- --slot "02" --html "privat/mein-geschenk.html"
```

Der erste Aufruf verwendet die bestehende Geschenkbox für einen Spendencode. Lass `--code` weg, um die Box vorab mit dem Namen und einem Hinweis auf den späteren Gutscheincode einzurichten. Der zweite zeigt eine eigene Seite, deren HTML und CSS du frei gestalten kannst. Lege CSS direkt in einem `<style>`-Element ab und bette bei Bedarf Bilder als Data-URLs ein. Die Seite läuft in einem isolierten Rahmen ohne JavaScript oder externe Ressourcen. Jede Zuweisung ersetzt nur die verschlüsselte Datei. Der Link und die QR-PNG bleiben gleich. Nach dem Push auf `main` liefert GitHub Pages die neue Version aus.

## Veröffentlichung über GitHub Pages

Nach dem gemeinsamen Test ein öffentliches Repository im persönlichen GitHub-Konto verwenden, in GitHub Pages den Branch und den Ordner `/docs` auswählen und HTTPS erzwingen. Vor dem ersten Push prüfen, welche Dateien Git erfasst. Die Positivliste in `.gitignore` lässt Quellcode, Dokumentation und die generierten verschlüsselten `.bin`-Dateien zu. Bei manuellen Uploads oder erzwungenem Staging greift die Liste nicht. [GitHub-Dokumentation zur Veröffentlichungsquelle](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

`docs/` enthält die statische Website. Jede Gutscheindatei nutzt AES-256-GCM mit einem zufälligen 256-Bit-Schlüssel und einem zufälligen 96-Bit-IV. Der Platzhalter, der Name mit Gutscheincode oder die eigene HTML-Seite werden vollständig verschlüsselt. Beim Aktualisieren wird derselbe Schlüssel mit einem neuen zufälligen IV verwendet. Schlüssel und zufällige Gutschein-ID stehen im URL-Fragment. Der Browser fordert anhand der ID die verschlüsselte Datei an und entschlüsselt sie lokal im Arbeitsspeicher. Die Seite nutzt eigene Styles und Skripte und lädt keine externen Ressourcen.

