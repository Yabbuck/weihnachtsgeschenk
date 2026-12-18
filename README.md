# Ein Weihnachtsgeschenk für dich

## Lokal ausprobieren

Im Projektordner mit Node.js (ab Version 18) und Python 3 ausführen.

```powershell
npm.cmd ci
npm.cmd run demo
python -m http.server 8174 --bind 127.0.0.1 --directory privat/demo/website
```

Einen der beiden Links aus `privat/demo/testlinks.txt` vollständig in Edge, Chrome oder Firefox öffnen. Die Seite begrüßt Mila oder Jörg. Nach „Geschenk öffnen“ erscheint der fiktive Gutscheincode. „Code kopieren“ übernimmt ihn in die Zwischenablage. „Gutschein einlösen“ öffnet die Seite von Effektiv Spenden in einem neuen Tab. Die Democodes sind nicht einlösbar. Für die Mobilansicht die Geräteemulation im Browser verwenden. Ein Handy kann über diese Loopback-Links nur auf einen Server zugreifen, der auf dem Handy selbst läuft. Die späteren QR-Codes für Handys verwenden die endgültige HTTPS-Adresse. [Web Crypto und sichere Kontexte](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts)

## Echte Gutscheine vorbereiten

Den Gutscheincode aus der E-Mail oder der Original-PDF übernehmen. Sobald die endgültige Adresse auf dem persönlichen GitHub-Konto feststeht, pro Gutschein einmal ausführen.

```powershell
npm.cmd run gutschein -- --name "Vorname" --code "GUTSCHEINCODE" --url "https://KONTO.github.io/REPO/"
```

Das Skript schreibt eine verschlüsselte Datei nach `docs/gifts/` und nennt den privaten Unterordner für `zugangslink.txt` und `qr-code.png`. Die PNG in hoher Auflösung mit weißem Rand drucken. Der Ausdruck und der vollständige Link geben jeweils Zugang zum selben Gutschein. Beides nur der beschenkten Person weitergeben. Bei erneutem Aufruf entstehen eine neue ID, ein neuer Schlüssel und ein neuer QR-Code.

## Später über GitHub Pages veröffentlichen

Nach dem gemeinsamen Test ein öffentliches Repository im persönlichen GitHub-Konto verwenden, in GitHub Pages den Branch und den Ordner `/docs` auswählen und HTTPS erzwingen. Vor dem ersten Push prüfen, welche Dateien Git erfasst. Die Positivliste in `.gitignore` lässt Quellcode, Dokumentation und die generierten verschlüsselten `.bin`-Dateien zu. Bei manuellen Uploads oder erzwungenem Staging greift die Liste nicht. [GitHub-Dokumentation zur Veröffentlichungsquelle](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

`docs/` enthält die statische Website. Jede Gutscheindatei nutzt AES-256-GCM mit einem zufälligen 256-Bit-Schlüssel und einem zufälligen 96-Bit-IV. Der Name und der Gutscheincode werden gemeinsam verschlüsselt. Schlüssel und zufällige Gutschein-ID stehen im URL-Fragment. Der Browser fordert anhand der ID die verschlüsselte Datei an und entschlüsselt sie lokal im Arbeitsspeicher. Die Seite nutzt eigene Styles und Skripte und lädt keine externen Ressourcen.

