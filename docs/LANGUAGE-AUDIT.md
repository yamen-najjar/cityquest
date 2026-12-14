# Taalcontrole CityQuest

Doel: een speler of beheerder kan de interface lezen in het Nederlands, Engels, Duits of Arabisch. Een taaltest zegt niets over de begaanbaarheid of veiligheid van een route.

## Herhalen

In een lokale checkout zonder productiegegevens of mailconfiguratie:

```sh
npm run typecheck
npm test
npm run build
npm run test:e2e -- languages.spec.ts a11y.spec.ts dutch.spec.ts map.spec.ts offline.spec.ts route-status.spec.ts marktbel-discovery.spec.ts marktbel-duo.spec.ts
```

De browsertests gebruiken Chrome op desktopformaat en met een mobiel profiel. De losse tests overlappen: tel aantallen van afzonderlijke runs niet bij elkaar op.

## Wat de controles afdekken

- De woordenboeken hebben dezelfde sleutels en variabelen, zonder lege tekst. De inhoudstest controleert ook gedeeltelijke taalsets, lege regels en onbedoeld terugvallen op Engels in verhalen, scènes, puzzels, steden, foto's, presentaties, routewaarschuwingen, de Marktbel en duo. Eigennamen, codes, merken en naamsvermeldingen mogen overeenkomen.
- De paginamatrix controleert titels, taal, leesrichting, springlink, manifest en breedte: homepage, stadsoverzicht en beide steden, aanbod, drie avonturen met dossier en spelstart, Marktbel, dashboard, account, offline, vijf juridische pagina's, 404 en zes nieuwsbriefweergaven. Ook getest: leeg zoekresultaat, inlogfouten, duo-bediening, lege offlinecache en Arabisch van rechts naar links.
- De taal van de beheerconsole volgt de laatste sitetaal, tenzij een beheerder op de console een eigen taal kiest. De server controleert rechten en taal vóór hij de voorkeur onder `/admin` bewaart. De keuze verandert de spelertaal niet. De preview gebruikt hetzelfde beheermenu. Inhoudscontroles tonen een vertaalde herstelactie met daarnaast de technische veldnaam. De uitklapbare brondiagnose blijft gelijk aan de Engelstalige ontwikkelmelding.
- De accountdownload behoudt zijn JSON-formaat. Bij ontbrekende configuratie of een verlopen sessie toont de browser een vertaalde melding. Technische velden in CSV, JSON en de API blijven stabiel.

## Extra lokale proef en grenzen

Met fictieve records en zonder echte backend: controleer bij 360 en 1280 px in alle vier talen overzicht, avonturen, spelers, toegang, nieuwsbrief, inhoudscontrole, de preview en het ingelogde account. Wissel van taal met de beheerknoppen; controleer richting, titel en inhoud na herladen, een gesimuleerde GPS-fout en een afwijkend bevestigingsadres. Herhaal bij 320 px met lege spelers-, toegangs- en abonneelijsten en een niet-bestaand account. Zonder sessie moeten alle zeven beheerpagina’s 404 geven. Gebruik nooit productiegegevens voor deze proef.

Dit is controle op dekking en gedrag, geen menselijke eindredactie van elke verhaalvertakking. Echte e-mailbezorging, aanmelden via een werkende inloglink, rechten en synchronisatie met een echte database, accountverwijdering en wijzigingen aan echte records zijn niet getest. De juridische voorbeeldteksten zijn niet inhoudelijk goedgekeurd. De schermproef is geen fysieke iOS-/Android-, locatie-, camera- of schermlezertest.
