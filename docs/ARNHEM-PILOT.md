# Het Duivelshuis-geheim | besloten buitenproef, Arnhem

**Niet vrijgegeven als wandelroute.** De acht spelpinnen zijn testdata, geen verzamellocaties. De zeven rechte lijnen samen zijn al circa 6,36 km (grootcirkelafstand, R = 6.371 km); een begaanbare weg, omleiding of alternatief kan langer zijn. De eerdere vermelding van 5 km en een tweede, afwijkend startpunt zijn daarom weggelaten. De speelduur is geen looptijdgarantie.

## Privéchecklist zonder internet

Draai na installatie van de afhankelijkheden in de projectmap:

```sh
npm run checklist:arnhem
```

Open `.cityquest-local/CityQuest-Arnhem-checklist.html` in een browser met JavaScript, niet in
een bestandsvoorbeeld. Het bestand is zelfstandig: geen server, account, locatiepermissie of upload.
Test vooraf met een proefnotitie, sluit de tab en open hetzelfde bestand offline in hetzelfde
browserprofiel. Lokale opslag van bestanden verschilt per browser en kan bij een gewijzigde
bestandsnaam of in privémodus wegvallen. Bij een waarschuwing: download vóór je afsluit.

Vul per halte GPS, QR en toegankelijkheid afzonderlijk in en beschrijf eventuele problemen.
**Download verslag** bewaart een leesbaar tekstbestand met de routeversie en acht haltes; stuur
geen namen, codes of locatiesporen mee. Download ook voordat je een nieuw checklistbestand maakt:
een andere routeversie begint leeg. **Wis deze versie** verwijdert na bevestiging alleen de huidige
versie. Een ingevuld verslag is geen routegoedkeuring. Bewaar bestand en verslag privé.

## Voor de begeleider

1. Open [het veldboek en de acht QR-kaarten](arnhem/veldboek.html) met de SVG-bestanden ernaast, of print het bijbehorende PDF-bestand op A4, ware grootte. Houd de kaarten zelf vast. Plak niets op gebouwen of straatmeubilair. De codes zijn géén links en geen bewijs van aanwezigheid.
2. **Eerste inspectie: Korenmarkt, Arnhem, aan de kant van de Luthersestraat**, overdag. Kies ter plekke een ruime openbare plek buiten de looplijn. Is die niet beschikbaar, sla de proef over. Laat één persoon voorgaan met de telefoon opgeborgen; de tweede noteert pas bij stilstand. Test eerst alleen de binnenstad (1–4); beoordeel de drie langere uitstappen en de terugweg afzonderlijk voordat je de volledige route achter elkaar probeert.
3. Gebruik de productieversie op **vertrouwde HTTPS** voor een eigen telefoon. Een onbeveiligd lokaal IP-adres biedt geen betrouwbare camera, geolocatie of serviceworker. Op de Mac: `npm run build && npm start`, vervolgens `http://localhost:3000/nl/play/het-duivelshuis`. Localhost op een telefoon verwijst naar de telefoon zelf. Er is geen testomgeving op internet gepubliceerd.
4. Open het avontuur met bereik, wacht op de offlinebevestiging. Start een nieuw proefspel in een apart browserprofiel. Leg toestel, browser en omstandigheden vast. Laat een tweede persoon de kaart van de juiste halte tonen. Speel bij gevaar of ontoegankelijkheid elders handmatig verder. Achter deuren, in archieven, klokkenkamers, bij de waterrand of op een binnenplaats hoeft niemand te zijn.
5. Check vóór vertrek [wegwerkzaamheden](https://www.arnhem.nl/alle-onderwerpen/verkeer/wegwerkzaamheden/) en actuele borden. Rond [3FM Serious Request 2026](https://www.arnhem.nl/alle-onderwerpen/herdenkingen-en-evenementen/glazen-huis-3fm-serious-request-2026-in-arnhem/3fm-serious-request-verkeersmaatregelen-in-de-binnenstad/) gelden tijdelijke verkeersmaatregelen. Op 18–24 december is het westelijke voetpad aan de Beekstraat tussen Walburgstraat en Damstraat dicht. Plan de representatieve binnenstadsproef bij voorkeur buiten de evenementendrukte. Volg nooit de stippellijn als wandelpad.

## Onderbouwde volgorde, geen navigatie

| # | Openbare buitenruimte om te beoordelen | Ter plekke te onderzoeken |
|---|---|---|
| 1 | Korenmarkt, zijde Luthersestraat | Vrije wachtplek en een alternatief buiten de terrassen. |
| 2 | Duivelshuis, zicht op de gevel vanaf de Walburgstraat | Beoordeel toegang via de winkelstraten richting Kerkplein. Blokkeer geen deur of oversteek. |
| 3 | Markt, noordzijde van de Sabelspoort | Onderzoek de verbinding vanaf Walburgstraat/Turfstraat. Blijf op het plein; toegang tot de poort is niet nodig. |
| 4 | Kerkplein, buiten bij de Eusebius | Terug langs de Markt. Controleer drukte, oversteek en obstakels. Gebruik Lena’s schets in het spel, geen torenbezoek. |
| 5 | Park Sonsbeek, omgeving Molenplaats, Zijpendaalseweg 24A | Verken de verbinding vanuit het centrum naar de parkentree. Meet helling en verharding. Een bezoek aan de waterval is niet nodig. |
| 6 | Bovenkant Rijnkade, omgeving Airborne at the Bridge | Terug via de binnenstad naar een officiële oversteek. Controleer hoogwater, verkeer en afzettingen. Niet afdalen of de brug over. |
| 7 | Utrechtseweg, buiten bij Museum Arnhem, nr. 87 | Beoordeel een voetgangersverbinding via de stationsomgeving. Controleer de helling, rustplekken en terugweg. Geen tuin of gebouw nodig. |
| 8 | Terug richting centrum naar de openbare gevelzijde van het Duivelshuis | Beoordeel de terugweg afzonderlijk. De fictieve binnenplaats is geen bestemming. Hergebruik het veilige punt van halte 2 als dat mogelijk blijkt. |

Bronnen voor de plaatsnamen en aandachtspunten, geraadpleegd op 13 december 2026: [Historische stadsroute van Visit Arnhem](https://www.visitarnhem.com/uploads/media/5cb59525f27a1/stadswandeling-arnhem-2019.pdf?token=%2Fuploads%2Fmedia%2F5cb59525f27a1%2Fstadswandeling-arnhem-2019.pdf) (Korenmarkt, Markt, gevel, Sabelspoort, Rijnkade; niet als actuele omleidingskaart gebruiken), [Provincie Gelderland](https://www.gelderland.nl/themas/cultuur-en-erfgoed/open-monumentendag-bij-het-huis-der-provincie), [Eusebius](https://eusebius.nl/over-de-eusebius/beelden-op-de-kerk/), [IVN Arnhem](https://www.ivn.nl/afdeling/arnhem/op-pad-zonder-gids/natuurpad-park-sonsbeek/) en [Museum Arnhem](https://museumarnhem.nl/nl/plan-je-bezoek). IVN noemt zijn eigen natuurpad niet rolstoelgeschikt. Dat is geen oordeel over elk parkpad; er is nog geen drempelvrije route vastgesteld. Het getal 1545 is een spelcode, geen bewezen bouwjaar.

## Beslissen na de proef

- Noteer per halte een herkenbaar openbaar referentiepunt, gemeten afstand en tijd vanaf de vorige halte, wegbreedte, helling, drempels, oversteken, rustplek en een werkelijk geteste omweg. Geen persoonsgegevens, herkenbare omstanders of GPS-spoor van spelers vastleggen. Registreer desgewenst alleen de coördinaten van een goedgekeurde vaste stop.
- Meet GPS op de veilige plek, nooit door een pin achterna te lopen. De app gebruikt 40 m met maximaal 60 m extra GPS-onzekerheid. Controleer drie keer op twee telefoons, ook vanaf een naburige halte; noteer afwijking en onterechte acceptatie. Probeer een verkeerde en de juiste kaart, weiger de camera en herstel via handmatige bevestiging. Test ook op iOS/Safari met VoiceOver en Android/Chrome met TalkBack.
- Ga na het voorbereiden offline, herlaad, los een puzzel op, sluit en heropen dezelfde spel-URL, en herstel daarna de verbinding. Controleer taal, notities en voortgang. De kaarttegels hoeven niet offline beschikbaar te zijn. Test accountsynchronisatie apart in een goedgekeurde testomgeving.
- **Niet vrijgeven** bij onveilige of ontoegankelijke passages zonder getest alternatief, ontbrekende toestemming, onbetrouwbare locatie- of handmatige controle, verloren voortgang of niet geteste haltes. Eerst herstellen en opnieuw lopen. De demo blijft gesimuleerd tot expliciet akkoord; zet niet automatisch iets live. Voor vaste QR-bordjes is vooraf toestemming van de beheerder nodig.

Controleer vóór een proef de brongegevens vanuit de projectmap:

```sh
npm run check:routes
```

Deze controle draait automatisch vóór `npm run build` (ook in CI). `npm run pilot`, de stagingtool
en de browsertests roepen Next rechtstreeks aan; draai het commando dan eerst apart. De melding
‘gesimuleerd’ is geen fout en zeker geen bewijs dat een route is gelopen. De controle vergelijkt
de ingestelde QR-waarden, niet de afdrukken. Zie [de criteria](NEW-ADVENTURE.md#route-data-gate).

Noteer de volledige **routeversie** uit de controle bij het veldverslag van de definitieve proef.
Het commando keurt niets goed. Wijzigingen aan onder meer gps, QR, loopteksten of toegankelijkheid
maken een eerdere goedkeuring ongeldig, ook bij dezelfde halte-ID’s. Verwijder dan `fieldReview`
voor de digitale demo. Test opnieuw op locatie vóór een [nieuwe goedkeuring](NEW-ADVENTURE.md#player-facing-route-status).
Controleer ook fysieke veranderingen die de software niet kan zien, zoals verplaatste bordjes.

Technische controle: `npm run typecheck`, `npm test`, `npm run test:e2e -- tests/e2e/arnhem-pilot.spec.ts tests/e2e/duivelshuis.spec.ts tests/e2e/map.spec.ts tests/e2e/dutch.spec.ts`. De pilotproef gebruikt nagebootste GPS en een videostream met de echte kaartafbeeldingen. Dat vervangt geen buitenproef.

## Zittende spelmodus en te onderzoeken alternatief

Op de spelpagina staat **Spelen zonder trappen of camera**. Die keuze is ook onderweg bij elk volgend
controlepunt te wijzigen. Met de optie aan speel je alle acht hoofdstukken op één plek, ook thuis.
Plaatsnamen in de tekst zijn dan alleen decor. Er verschijnt geen routekaart, loopopdracht, QR-scanner
of gps-controle. **Open de puzzel zonder te reizen** opent dezelfde puzzel met dezelfde bewijzen en
puntentelling. De keuze wordt lokaal per avontuur bewaard, niet gekoppeld aan een account.

**Alleen voor de begeleider, nog niet als route aanbieden:** onderzoek eerst een stationaire variant
op de Korenmarkt vanaf de zijde van de Luthersestraat, met toestemming voor het gebruik van een
geschikte zitplek indien nodig. Beoordeel daarna uitsluitend de korte binnenstadsvariant met
inspectiepunten 1–4 uit de tabel. Speel de overige hoofdstukken digitaal op een geschikte rustplek.
Keer niet vanzelfsprekend via dezelfde weg terug: toets beide richtingen. De parkhelling, kade,
het museum en alle binnenruimtes zijn geen onderdeel van dit alternatief.

- Meet per overgang vrije breedte, drempelhoogte, lengte en hellingspercentage in beide richtingen.
  Noteer ondergrond, afwatering, rustplekken, toegankelijke toiletten en feitelijke oversteken.
- Leg een omweg vast bij hoogteverschillen of obstakels en test die ook met een ervaringsdeskundige.
  Bij twijfel blijft alleen de digitale variant beschikbaar, zonder advies om ter plaatse te komen.
- Test zonder cameratoestemming, zonder locatietoestemming en zonder internet na de download.
  Controleer terugkeer naar de normale modus, toetsenbord, VoiceOver en TalkBack op echte toestellen.
- De optie maakt het **spel** zonder lopen speelbaar. Zij bewijst niets over de toegankelijkheid van de
  straten. Geen routeclaim of vrijgave voordat de volledige heen- en terugweg werkelijk is beoordeeld.
