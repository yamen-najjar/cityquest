# Besloten praktijktest op één VPS

Alleen voor een **nieuwe, afzonderlijke testhost** met Linux/systemd, Caddy ≥ 2.8 en een
ondersteunde Node-LTS in `/usr/bin/node` (bijvoorbeeld Node 24). Gebruik een eigen stagingdomein,
nooit het productiedomein of een origin die eerder een serviceworker had. Gebruik geen domein
waarop productie-anmeldcookies ook gelden. Geen CDN, andere upstream, publiek Node-poortnummer,
gedeelde caches of meerdere app-workers. Het Node-startscript bewaakt één Next-server op
`127.0.0.1:3180`. Kamers leven in dat ene proces en verdwijnen bij elke restart.

## Vooraf

- Bevestig de exacte testhost, DNS-beheer, OS, bestaande reverse proxy en vrije loopbackpoort.
  Maak een back-up van de bestaande proxyconfiguratie. Vervang nooit de hele Caddyfile.
  Laat bij afwijkingen eerst een beheerder het ontwerp aanpassen. Gebruik een vertrouwde
  VPS zonder andere onbetrouwbare lokale gebruikers: die zouden loopback kunnen benaderen.
- Alleen Caddy luistert voor de site publiek op 80/443. Laat de firewall 3180 en de Caddy-adminpoort
  van buiten blokkeren, ook over IPv6. Houd beheer apart. Controleer A en eventuele AAAA, hostnaam
  en bereikbaarheid voor automatisch HTTPS. Publiceer geen extra DNS-naam voor de backend.
- Laat de beheerder een niet-inlogbare gebruiker en groep `cityquest-stage` maken en
  `/srv/cityquest-stage/releases` aanmaken. Bouw als aparte, niet-geprivilegieerde bouwgebruiker.
  Geen productie-omgevingsbestanden, Supabase, mail, betaalgegevens, echte spelers of persoonsgegevens.
  Test met verzonnen teamnamen. Externe kaarttegels kunnen de browser-IP zien; vraag alleen de
  benodigde toestemmingen. Lokale spelvoortgang blijft ook in privémodus op het toestel staan.

## 1. Bouw een nieuwe, onveranderlijke release

In een vertrouwde Git-checkout op de bouwmachine met hetzelfde OS en dezelfde architectuur.
Gebruik een gecontroleerde *volledige* commit-ID en vervang de voorbeeldhost. Doe dit op de VPS
alleen als de beheerder dat heeft toegestaan. Maak voor elke uitrol een nieuwe map.

```sh
set -eu
rev=$(git rev-parse --verify 'HEAD^{commit}')
origin=https://preview.example.invalid
mode=private
release=/srv/cityquest-stage/releases/$rev-$mode
mkdir "$release"
git archive --format=tar --output="$release/source.tar" "$rev"
tar -xf "$release/source.tar" -C "$release"
unlink "$release/source.tar"
cd "$release"
npm ci --include=dev
node ops/staging/stage.mjs build "$origin" "$rev" "$mode"
```

Bouw in een schone sessie zonder productievariabelen of private npm-configuratie. Het script weigert
`.env*` behalve de ongemodificeerde `.env.example`, weigert een bestaande `.next` en geeft Next
alleen een expliciete lijst variabelen mee. De HTTPS-origin en modus worden **tijdens de build**
vastgelegd. Gebruik nooit de build van de gewone site. De niet-geheime releasestempel staat in
`.next/cityquest-stage.json`. Maak de release na de build alleen-lezen voor de runtimegebruiker,
met als enige schrijfbare uitzondering `.next/cache` (eigendom `cityquest-stage`).
Controleer lees- en traverserechten van alle bovenliggende mappen.

## 2. Start op loopback

Inspecteer de unit, laat het pad naar Node controleren en installeer als beheerder alleen de
nieuwe unit. Verifieer dat `current` afwezig is of een eigen staging-symlink is. Noteer het vorige
doel vóór de wissel. Gebruik een unieke tijdelijke symlink in dezelfde map, bijvoorbeeld:

```sh
base=/srv/cityquest-stage
readlink "$base/current" || true
ln -s "$release" "$base/.next-$rev-$mode"
mv -Tf "$base/.next-$rev-$mode" "$base/current"
sudo install -m 0644 "$release/ops/staging/cityquest-stage.service" /etc/systemd/system/
sudo systemd-analyze verify /etc/systemd/system/cityquest-stage.service
sudo systemctl daemon-reload
sudo systemctl restart cityquest-stage
sudo systemctl status cityquest-stage --no-pager
ss -ltn | grep ':3180'
cd "$base/current"
node ops/staging/smoke.mjs local "$rev"
```

Stop bij elke afwijking. Controleer dat **alleen 127.0.0.1** luistert. De lokale proef controleert
versie, modus, canonieke URL, homepage, beide Arnhem-spellen, serviceworkerbestand en aanmaken/sluiten
van een tijdelijke duokamer. Dit bewijst nog geen werkende HTTPS-toegang.

## 3. Beveilig alle externe routes vóór het toelaten van testers

Maak als beheerder buiten Git `/etc/caddy/cityquest-testers` (eigenaar root, groep caddy, modus
0640). Eén unieke gebruikersnaam per tester, één spatie, dan de bcrypt-hash van
`caddy hash-password` met interactieve invoer. Geen wachtwoord in shellargumenten, logs, chat of
bestanden in de release. Lever inloggegevens alleen via een afgesproken beveiligd kanaal.
Controleer of het bestand niet leeg is. Bewaar ook het hashbestand buiten de documentroot.

Kopieer het **siteblok** uit `Caddyfile` naar een beheerde include, vervang alleen de hostnaam en
importeer deze include één keer vanuit de bestaande Caddyfile. De authenticatiestap hoort vóór alle
antwoorden, inclusief API, assets, worker, beheer, sitemap en robots. Verwijder de authheader vóór
de proxy naar Node. `noindex` is geen toegangsbeveiliging. Laat HTTP alleen naar HTTPS omleiden.
Geen request-bodylogging of logging van authenticatie, kamersleutels en codes.

```sh
sudo -u caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
sudo systemctl reload caddy
node ops/staging/smoke.mjs edge "$rev"
```

Controleer vanaf een ander netwerk dat de HTTPS-host zonder login op alle geteste paden **401**
geeft, ook bij een ongeldig wachtwoord. Poort 3180 mag daar niet bereikbaar zijn. Controleer daarna
met `curl --user TESTER --fail --silent --show-error --dump-header - --output /dev/null "$origin/nl"`
(wachtwoord interactief; niet met `-k`) op 200, juiste `X-CityQuest-Release`, `X-CityQuest-Mode`
en `X-Robots-Tag`. Controleer in een schoon browserprofiel de primaire knop, afbeeldingen en beide
spelpagina’s. Privémodus: geen downloadknop, geen serviceworker, na geldige login geeft /sw.js 404.
Laat twee testers de [duoproef](../../docs/MARKTBEL.md)
uitvoeren. Activeer starten bij boot alleen na een geslaagde proef en toestemming van de beheerder.

## Offline proef: uitsluitend na expliciete keuze

Gebruik een **andere verse HTTPS-hostnaam**, aparte browserprofielen en uitsluitend fictieve data.
Geen gelijktijdige tweede site naar dezelfde backend: trek het vorige siteblok in, verifieer dat het
niet meer proxyt en bouw opnieuw met de nieuwe origin en `mode=offline-demo`. Gebruik de
bovenstaande stappen opnieuw. Laat bij deze site **alle authenticatie intact** en vervang alleen de
twee gemarkeerde regels in het Caddy-siteblok door:

```caddyfile
@cacheable path /_next/static/* /_next/image /photos/* /assets/*
@other not path /_next/static/* /_next/image /photos/* /assets/*
header @cacheable >Cache-Control "private, no-cache"
header @other >Cache-Control "private, no-store"
```

Alle netwerkverzoeken blijven beschermd. De worker bewaart echter bewust spelpagina’s en bestanden
in browseropslag; solo-antwoorden en voortgang staan lokaal. **Na intrekken van de login kan een
eerder toegelaten toestel opgeslagen materiaal nog openen.** Ook een serverrollback wist dit niet.
De duo-API werkt alleen online. Stop als de browser de Basic-inlog niet doorgeeft aan de worker;
maak geen publieke uitzonderingen. Controleer met echte iOS/Safari- en Android/Chrome-toestellen:
download, bevestiging, vliegtuigstand, heropen dezelfde spel-URL, handmatige controle, GPS,
QR-testkaart en herstel van de verbinding volgens het [veldplan](../../docs/ARNHEM-PILOT.md).
Wis na afloop per toestel de sitegegevens en eventuele geïnstalleerde webapp, verwijder de worker,
sluit het profiel en trek testerlogins in. Gebruik deze origin niet later voor privégegevens.

## Terugzetten of sluiten

Stop de test bij een ongeautoriseerde 200, onjuist certificaat of twijfel over de host. Haal eerst
de betreffende staging-include uit de actieve configuratie, valideer en herlaad Caddy; laat andere
sites intact. Stop bij twijfel ook de staging-unit. Zet voor rollback de symlink met dezelfde
atomaire wissel terug naar de eerder bewaarde release **van dezelfde origin en modus**, herstel
zo nodig ook de bijbehorende unit en proxy-instellingen, herstart en herhaal beide rookproeven.
Gebruik na een releasewissel een schoon browserprofiel. Geen eerdere release? Laat de testsite uit.
Bij afsluiting: sluit de unit, verwijder de testtoegang en laat de beheerder staging-DNS opruimen.

Referenties: [Caddy HTTPS](https://caddyserver.com/docs/automatic-https),
[Basic Auth](https://caddyserver.com/docs/caddyfile/directives/basic_auth),
[routevolgorde](https://caddyserver.com/docs/caddyfile/directives/route),
[proxyheaders](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy),
[headerbeleid](https://caddyserver.com/docs/caddyfile/directives/header),
[systemd](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html),
[Next.js-buildvariabelen](https://nextjs.org/docs/15/app/guides/environment-variables) en
[browsercredentials](https://developer.mozilla.org/en-US/docs/Web/API/Request/credentials).
