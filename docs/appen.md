# Appen till App Store och Google Play

Appen är byggd och provad i webbläsare mot en låtsasbutik med 255 skor. Den har körts i simulerade telefoner men aldrig i en riktig. Börja där.

## Det du behöver

| Konto | Till |
|---|---|
| Apple Developer Program | App Store. Kostar en årsavgift. Ett företagskonto kräver ett D-U-N-S-nummer. |
| Google Play Console | Google Play. Kostar en engångsavgift. |
| Expo | Bygger apparna i molnet. Det finns en gratisnivå. |

Kontrollera priserna hos dem innan du betalar.

## Innan första bygget

1. Bestäm appens id. Det står på fyra ställen i `apps/app/app.json`: `bundleIdentifier`, `package`, `groupIdentifier` och i kontots inställningar hos Apple och Google. Nu är det `se.kardua.app`. Det går aldrig att ändra efter att appen har släppts.
2. Kontrollera sajtens adress. Den står i `apps/app/eas.json` och i `apps/app/store.config.json` som `https://kardua.se`. Köp domänen först, eller byt till den du har. Utan rätt adress har appen inga skor.
3. Sajten ska vara upplagd och `npm run koll` ska inte visa något som måste rättas.

## Så byggs den

```bash
cd apps/app
npx eas-cli login
npx eas-cli init
npx eas-cli build --profile preview --platform all
```

Det sista ger en länk som du öppnar i telefonen. När den är provad:

```bash
npx eas-cli build --profile production --platform all
npx eas-cli submit --platform all
npx eas-cli metadata:push
```

`submit` till Google Play lägger appen i det interna spåret som utkast. Hos Apple hamnar den i TestFlight. Inget syns för kunder förrän du själv trycker på släpp.

Appen kräver iOS 16.4 eller Android 10 och senare. Widgeten på Android behöver det.

## Prova på en riktig telefon

GitHub bygger appen på riktigt vid varje ändring och går igenom den i en simulerad iPhone och en simulerad Android (`.github/workflows/telefoner.yml`). Det visar att den startar, att köpet går genom kassan till hyllan och att måtten finns kvar. Hur den känns i handen visar bara en riktig telefon.

På en iPhone och en äldre Android:

- [ ] Skrolla Skor från topp till botten. Inget ska hacka.
- [ ] Dra lampan över skon. Telefonen ska vibrera svagt.
- [ ] Mät fötterna, stäng appen helt och öppna den igen. Måtten ska vara kvar.
- [ ] Lägg en sko i korgen och gå till kassan. Betala med ett testkort.
- [ ] Efter köpet ska skon stå på Skohyllan och korgen vara tom.
- [ ] Ta ett foto till Studion och till en egen sko på hyllan. Säg nej till kameran en gång och se att det går att gå vidare.
- [ ] Sätt på aviseringen i Dagens skor och se att den kommer.
- [ ] Lägg widgeten på hemskärmen.
- [ ] Slå på flygplansläge och öppna appen. Den ska säga att skorna inte gick att hämta.
- [ ] Sätt största textstorleken och gå igenom Skor, en sko och Varukorg.
- [ ] Slå på skärmläsaren (VoiceOver eller TalkBack) och lägg en sko i korgen utan att titta.
- [ ] Byt telefonens språk till engelska.

## Frågorna om integritet

Svaren gäller appen som den är byggd nu. Lägger du till en mätning eller reklam ändras de.

| Uppgift | Lämnar den telefonen? | Svar till Apple och Google |
|---|---|---|
| Fotmått, hyllan, gillade skor, bilder på egna skor | Nej | Samlas inte in |
| Mejladress | Bara när kunden trycker på Säg till mig. Den raderas när mejlet har gått, annars efter 90 dagar. | Samlas in, för appens funktion. Kopplad till kunden. |
| Foto till provning på egna ben (AI) | Bara när kunden trycker på knappen. Vi sparar det inte. | Beror på hur länge FASHN och fal sparar det. Läs deras avtal och svara efter det. |
| Text och foto i Fråga | Skickas till vår server och till Anthropic. Vi sparar det inte. | Samma sak: svara efter Anthropics avtal. |
| Stad i Dagens skor | Bara stadens namn, för vädret | Ungefärlig plats samlas inte in. Kunden väljer staden själv. |
| Köp och betalning | Sköts av Shopifys kassa | Köphistorik samlas in av butiken |
| Spårning mellan appar, reklam-id | Nej | Nej |

För Apple står samma svar i appens integritetsfil: `privacyManifests` i `apps/app/app.json`. Ändrar du ett svar, ändra på båda ställena.

Appen har inget konto. Den som vill ha konto använder sajten, och där går det att radera.

## Texterna i App Store

De står i `apps/app/store.config.json` på svenska och engelska och skickas med `metadata:push`. Google Play fyller du i för hand med samma text.

Butiksbilderna tar du i den färdiga appen på telefonen. Apple vill ha 6,9 tum och Google minst två bilder. Förslag i ordning: Skoröntgen, en sko med storleken som sitter, Hjälp mig välja, Skohyllan och Studion.

Använd inte exempelskorna i butiksbilderna när riktiga skor finns.

## Åldersgräns

Appen har inget som kräver en åldersgräns. Provning med AI på egna ben är bara för vuxna, och det står i appen.
