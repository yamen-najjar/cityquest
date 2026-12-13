# De verdwenen marktbel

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

## Samen spelen (online proef)

1. Open op beide toestellen dezelfde vertrouwde HTTPS-installatie, met één draaiend Next.js-proces.
   Voor tests op één computer werken twee afzonderlijke browserprofielen op localhost.
2. Kies **Samen op twee toestellen**. De eerste speler kiest **Maak een duo** en leest de eenmalige code
   voor aan de tweede speler. De tweede kiest **Sluit aan**. Deel de code niet openbaar.
3. De kaartspeler ziet het kraamplan. De andere speler ziet getuigenissen of bewijs. Bespreek de
   informatie buiten de app. Antwoorden gaan om de beurt: kaart, bewijs, kaart. Beide schermen tonen
   na elke oplossing dezelfde stap. De tweede speler kan een andere taal gebruiken.
4. Zet één toestel kort offline. Controleer dat geen antwoorden namens het duo worden opgeslagen en
   dat de laatste serverstap na herstel verschijnt. Herladen binnen hetzelfde tabblad werkt met
   sessieopslag. **Beëindig voor beiden** sluit de kamer; solo-voortgang verandert niet.

Deze proef is geen gedistribueerde dienst: de kamer bestaat alleen in één serverproces en verloopt na
45 minuten of bij een herstart. Een andere serverinstantie kent de kamer niet. Geen offline co-op.
Gesloten of verlopen kamers zijn niet meer toegankelijk. Verlopen data wordt bij een volgend verzoek
opgeruimd. Kortstondige verzoeklimieten per client. Een limiet van 512 kamers voorkomt onbeperkte groei.
De server bewaart willekeurige toegangssleutels en de huidige stap, geen spelersnamen, locatie of
antwoordgeschiedenis. De koppelsleutel wordt eenmalig ingeruild voor een aparte rolgebonden sleutel.
Sleutels reizen in POST-inhoud, niet in links; antwoorden zijn no-store. Log geen request bodies.
Rolgebonden aanwijzingen zijn spelregels, geen geheimen: dezelfde fictieve inhoud bestaat in de soloversie.
Voor gebruik op meerdere servers is een gedeelde opslag met atomaire voortgang en verval nodig.
