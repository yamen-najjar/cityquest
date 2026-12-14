# De verdwenen marktbel

## Lokale spelersproef op één computer

1. Gebruik een schone projectkopie zonder eigen `.env`-bestanden, Node 20.9+ en geïnstalleerde
   afhankelijkheden (eenmalig `npm ci` in een nieuwe kopie). Start vanuit de projectmap
   `npm run pilot`. Dit bouwt en start de demo zonder accountinstellingen. Laat de terminal open.
   Draai niet tegelijk de browsertests: die gebruiken dezelfde buildmap.
2. Open [het observatieblad](marktbel-proefblad.html) lokaal in de browser. Print één A4 per ronde.
   Gebruik een leeg, niet-gesynchroniseerd testprofiel. Open na **Ready** [de startpagina](http://127.0.0.1:3191/nl).
   Voor duo: open hetzelfde adres ook in een **tweede, apart profiel** op deze computer. Zet de vensters
   naast elkaar. Een tweede tab is geen apart profiel. Voor andere talen: vervang `/nl` door `/de`, `/en` of `/ar`.
3. Lees alleen de opdracht op het blad voor. Begin met solo; gebruik voor een onafhankelijke duometing
   andere spelers. Laat hen overleggen en om de beurt de computer bedienen. Gebruik de uitleg hieronder
   alleen als ze erom vragen. Noteer hulp en stop de tijd vóór herstart of afsluiten.
4. Kijk per spelvorm of nieuwe spelers zonder hulp de eindstreep halen. Vergelijk alleen ononderbroken,
   voltooide eerste pogingen met het **streefbereik** van 15–20 minuten. Noteer afhakers en hulp apart:
   een snelle speelduur bewijst niet dat het spel duidelijk was.
5. Sluit de duokamer en verwijder na elke ronde uitsluitend de tijdelijke profielen (ook lokale spelopslag).
   Stop de server na de laatste proef met **Ctrl+C**. De URL is alleen voor deze computer.

### Technische controle buiten de meting

Gebruik hiervoor aparte testprofielen. Solo: kies **Download dit avontuur**, wacht op de gereedmelding,
zet in Chrome DevTools → Network het profiel op **Offline**, herlaad de spelpagina en speel uit.
Controleer of opnieuw spelen beschikbaar is. Zet terug op **No throttling**: de volgende zaak moet
verschijnen. Voor de duocontrole hieronder pas je dit alleen toe in het tweede venster.
Schakel niet de wifi uit als test: de lokale server blijft bereikbaar. Dit is netwerksimulatie,
geen echte telefoonproef. Registreer technische bevindingen los van de papieren speelduur.

## Publieke speluitleg en vindbaarheid

Via **Over de marktbel** op de startpagina, in de catalogus en op de Arnhem-pagina kom je op
`/{taal}/adventures/marktbel` (nl, en, de, ar). Houd deze introductie vrij van oplossingen en
spelgegevens. Alleen de introductie hoort in de sitemap; de directe spelknoppen en **Speel verder**
blijven naar `/{taal}/play/marktbel` wijzen. De vier exacte uitzonderingen in `robots.txt` laten
zoekmachines op dat spelscherm de instructie `noindex` lezen. Andere spelpaden blijven uitgesloten.

Stel vóór een publieke build `NEXT_PUBLIC_SITE_URL` in op de definitieve HTTPS-oorsprong zonder
taalpad, zodat canonicals, taalalternatieven, linkvoorbeelden en sitemap dezelfde basis gebruiken.
Een testomgeving met `NEXT_PUBLIC_CQ_STAGE` blijft bewust sitebreed op `noindex` staan.
Controleer lokaal in een aparte, schone kopie zonder draaiende pilot of stage-instellingen:
`npx playwright test marktbel-landing.spec.ts`. Deze test controleert de server-HTML zonder JavaScript
en loopt vanuit de site door tot de eerste puzzel. Hij meet geen indexering of zoekpositie.

## Speluitleg voor de begeleider

Kies **Speel De verdwenen marktbel** op de startpagina. De zaak staat ook in het stedenoverzicht,
op de Arnhem-pagina en in de catalogus. Filter op Arnhem, Detective, Tot 90 min en Makkelijk.
**Alleen** omvat alle zaken voor één speler. **Online duo** toont uitsluitend zaken met twee
gekoppelde toestellen. De mini-zaak is ook geschikt voor twee vrienden, gezinsleden of een stel.
Open `/nl/play/marktbel`. De Korenmarkt is het decor; de kramen, prijzen, personen en gebeurtenissen
zijn fictief. Er is geen fysieke route nodig. Meet met proefspelers of de beoogde 15–20 minuten kloppen.
De rechtstreekse solo-download bewaart pagina en spelbestanden. Heropen exact dezelfde taal en URL in
dezelfde browser. Solovoortgang blijft op het toestel. Er is geen koppeling aan een account.
Na de afloop verwijst **Volgende zaak** naar de informatiepagina van Het Duivelshuis-geheim in
dezelfde taal. Offline blijft opnieuw spelen beschikbaar. Na herstel van de verbinding verschijnt
de link vanzelf. De langere demo gebruikt gesimuleerde controlepunten en is geen geteste wandelroute.

## Speel verder vanaf de startpagina

Na een solostart toont **Speel verder** alleen de titel van de laatst bewaarde, onafgemaakte zaak.
De knop gaat in één keer naar de puzzel of het hoofdstuk, in de taal van de startpagina.
Een account is niet nodig. De naam van het team, antwoorden en notities komen niet op de startpagina.
Afgeronde of verloren zaken tellen niet mee. Een oude Marktbel-stand zonder tijdstip komt alleen in
aanmerking als er geen recentere gedateerde zaak is. De gewone startknop en andere zaken blijven staan.

**Speel verder** opent bij de Marktbel uitdrukkelijk de solostand. Een bestaand duo blijft apart
bewaard: kies **Terug naar duo** of open de normale mini-zaak. Offline verschijnt de snelkoppeling
alleen voor een beschikbare download in die taal. Een download slaat niet automatisch de startpagina
op; bewaar voor onderweg ook het adres van de spelpagina zelf.

## Samen spelen (online proef)

1. Open op beide toestellen dezelfde vertrouwde HTTPS-installatie, met één draaiend Next.js-proces.
   Voor tests op één computer werken twee afzonderlijke browserprofielen op localhost.
2. Kies **Samen op twee toestellen**. De eerste speler kiest **Maak een duo** en leest de eenmalige code
   voor aan de tweede speler. De tweede kiest **Sluit aan**. Deel de code niet openbaar.
3. De kaartspeler ziet het kraamplan. De andere speler ziet getuigenissen of bewijs. Bespreek de
   informatie buiten de app. Antwoorden gaan om de beurt: kaart, bewijs, kaart. Beide schermen tonen
   na elke oplossing dezelfde stap. De tweede speler kan een andere taal gebruiken.
4. Zet één toestel kort offline. Controleer dat geen antwoorden namens het duo worden opgeslagen en
   dat de laatste serverstap na herstel verschijnt. Sluit het tabblad van één speler, laat de ander
   verder spelen en open de mini-zaak opnieuw in hetzelfde browserprofiel en op dezelfde installatie.
   De server bevestigt eerst de rol en de laatste stap. Zonder netwerk wordt opnieuw geprobeerd.
5. **Beëindig voor beiden** sluit de kamer. **Vergeet duo in deze browser** wist na bevestiging
   alleen je eigen herstelmogelijkheid; terugkeren met de gebruikte code kan niet. De ander kan de
   kamer nog sluiten. Beide acties laten solo-voortgang intact.

Gebruik een eigen browserprofiel: wie dat profiel gebruikt, kan het duo hervatten. Herstel vergt
cookies en lokale opslag. Het werkt niet op een nieuw toestel, na wissen van sitegegevens of na het
sluiten van alle privévensters. De browser bewaart alleen een niet-geheime verwijzing en de uiterste
eindtijd in lokale opslag. De bijbehorende HttpOnly-cookie is beperkt tot de duo-API en vervalt op
hetzelfde moment als de kamer. Offline vergeten verwijdert de verwijzing direct; de onbereikbare
cookie vervalt vanzelf. Verlopen verwijzingen worden bij de volgende opening opgeruimd.

Deze proef is geen gedistribueerde dienst: de kamer bestaat alleen in één serverproces en verloopt na
45 minuten of bij een herstart. Een andere serverinstantie kent de kamer niet. Geen offline co-op.
Gesloten of verlopen kamers zijn niet meer toegankelijk. Verlopen data wordt bij een volgend verzoek
opgeruimd. Kortstondige verzoeklimieten per client. Een limiet van 512 kamers voorkomt onbeperkte groei.
De server bewaart willekeurige toegangssleutels en de huidige stap, geen spelersnamen, locatie of
antwoordgeschiedenis. De koppelsleutel wordt eenmalig ingeruild voor een aparte rolgebonden sleutel.
Nieuwe pagina's gebruiken een rolgebonden SameSite=Strict-cookie; oudere versies gebruiken POST-inhoud.
Nooit sleutels in links. Antwoorden zijn no-store. Log geen cookies, uitnodigingen of request bodies.
Rolgebonden aanwijzingen zijn spelregels, geen geheimen: dezelfde fictieve inhoud bestaat in de soloversie.
Voor gebruik op meerdere servers is een gedeelde opslag met atomaire voortgang en verval nodig.
