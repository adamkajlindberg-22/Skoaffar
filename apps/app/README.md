# Kardua, appen

Expo SDK 58, React Native 0.88. Fem flikar: Skor, Röntgen, Studion, Hyllan och Fråga. Dagens skor nås från Hyllan, från aviseringen och från widgeten.

| Verktyg | Var | Vad kunden gör |
| --- | --- | --- |
| Skor | `src/app/(flikar)/index.tsx` | Väljer sort på skoväggen eller i raden med tio sorter, eller trycker på vad man ska göra. Sist står vad alla kunder får, med vägar till verktygen. |
| Fotpasset | `src/app/fotpass.tsx` | Mäter längden på båda fötterna, och bredden om man vill. Bredden döms på den bredaste foten. Utan linjal räknas längden från en sko som sitter, helst från innersulans mått. Storleken visas även i UK, US och centimeter. |
| Svep | `src/app/svep.tsx` | Sveper själv eller två tillsammans. De gillade skorna finns under Gillade i Skor. |
| Jämför | `src/app/jamfor.tsx` | Lägger två skor under varandra i samma skala, med samma fot i, och ser skillnaden i millimeter. |
| Matcha | `src/app/matcha.tsx` | Väljer färgen på plagget eller läser den ur ett foto. Byxorna i fotot byter färg och skorna som går till visas med skälet, det egna paret först. Reglerna delas med sajten. |
| Ditt skoår | `src/app/skoaret.tsx` | Bläddrar bland årets siffror ur hyllan och sparar en bild. Nås från Hyllan när något par har varit ute. |
| Hjälp mig välja | `src/app/valj.tsx` | Svarar på fyra frågor och får ett par med skälen. Nås från Skor, Fråga och Alla verktyg. |
| Alla verktyg | `src/app/verktyg.tsx` | Samma tre grupper som på sajten, med ett foto var. Nås från Hyllan och från Skor. |
| Dina uppgifter | `src/app/uppgifter.tsx` | Ser vad telefonen har sparat, flyttar det till eller från sajten med en länk, eller raderar allt. |
| Studion | `src/komponenter/Stall.tsx` | Ställer en friställd sko i sitt eget foto eller på en av fyra platser. Inget foto lämnar telefonen. |
| Hyllan | `src/app/(flikar)/hyllan` | Fyller i glömda dagar två veckor bakåt, ser vilka andra par som var ute samma dag och ändrar namn, pris och antal gånger. |
| Provrundan | `src/app/(flikar)/hyllan/prova.tsx` | Svarar på fyra frågor när skorna har kommit, och får veta om de ska behållas, snöras om eller bytas. Svaret sparas på hyllan. |
| Snörningen | `src/app/(flikar)/hyllan/snorning.tsx` | Säger var skon känns fel och ser den omsnörd, ett steg i taget. |
| Packa | `src/app/(flikar)/hyllan/packa.tsx` | Väljer väder, underlag och dagar, och får så få par som möjligt ur sin egen hylla. |
| Laga | `src/app/(flikar)/hyllan/laga.tsx` | Väljer skadan och ser vem som lagar den, vad man gör nu och om det är värt skomakarens pris. |
| Skovård | `src/app/(flikar)/hyllan/vard.tsx` | Bockar av tre steg. Krämen har en äggklocka på tio minuter. På slutet noteras vården på skon. |
| Fråga | `src/app/(flikar)/fraga.tsx` | Frågar vidare med det förra i minnet. Ett snabbval visas bara om det ger minst en sko. Gäller frågan skor man redan har visas vägen till Snörningen, Laga, Packa eller Skovård. |

Appen ligger med flit utanför rotens npm-arbetsyta, eftersom sajten har en annan version av React. Den har eget `package.json` och eget lås. Den delade koden läses direkt ur `../../paket` (se `metro.config.js`), så kopiera den aldrig hit.

## Kör igång

```sh
cd apps/app
npm install
npx expo start          # Expo Go eller en egen utvecklingsversion
npm run webb            # i webbläsaren på port 3200, bara för att titta på skärmarna
```

```sh
npm run typer           # typkontroll
npm test                # tester av logiken. Vitest hämtas ur rotens node_modules, så kör npm install i roten först.
npx expo export --platform ios       # packar utan att bygga
npx expo export --platform android
```

`npm run bilder` gör om bilderna i `assets/bilder` från sajtens bilder. Skobilderna görs i två storlekar, den lilla heter `-liten`. Starta om Metro efteråt. `npm run snorning` ritar snöret i Snörningen, ett genomskinligt lager per steg, med sajtens egen `rita.ts`. Ändras fotot eller snörningen på sajten körs båda om. `npm run ikoner` ritar ikonerna ur logotypen i `@kardua/design`.

## Så hålls den jämn

- Bilder visas med `src/komponenter/Bild.tsx`, och `bild(väg, bredd)` väljer den lilla kopian eller ber Shopify om rätt bredd. Ange alltid rutans bredd.
- Skärmar läser bara sin del av kunddatan (`useHylla`, `useSvep`, `useArGillad`). Läs inte hela förrådet, då ritas skärmen om vid varje ändring.
- Det som följer fingret ligger på gränssnittstråden och ändrar bara `transform` och `opacity`. Fjäder och kurva finns i `src/lib/rorelse.ts`.
- Startbilden ligger kvar tills första bilden är ritad (`src/lib/start.ts`). Nätet, widgeten och aviseringarna väntar tills skärmen står still (`src/lib/vakna.ts`).

## Miljövariabler

| Namn | Vad den gör |
| --- | --- |
| `EXPO_PUBLIC_KARDUA_ADRESS` | Sajtens adress. Behövs för skor ur Shopify, väder, Studion och kassan. Med den visas också länkarna till måttbladet i Fotpasset och till På golvet på skons sida. |

Utan den arbetar appen helt i telefonen: exempelskorna visas, man väljer vädret själv och i Studion ställer man skon i fotot själv. AI-provningen syns först när servern säger att den är öppen.

Allt som heter `EXPO_PUBLIC_` går att läsa i den färdiga appen. Lägg aldrig en nyckel där. Nycklarna till Shopify och bildtjänsten finns bara på servern.

## Vad som kräver en egen utvecklingsversion

Kör `npx expo run:ios` eller `npx expo run:android` på en dator med Xcode eller Android Studio. I Expo Go fungerar resten av appen, men inte detta:

| Funktion | Paket | I Expo Go |
| --- | --- | --- |
| Widgeten Dagens skor | `expo-widgets`, både iOS och Android | Finns inte. Appen fungerar ändå. |
| Kassan inne i appen | `@shopify/checkout-kit-react-native` | Samma kassa öppnas i webbläsaren. |
| Väder i bakgrunden | `expo-background-task` | Vädret hämtas när appen öppnas. |
| Skobilden som följer med från listan | `react-native-reanimated`, med flaggan i `package.json` | Vanlig sidväxling. |
| Egen ikon och eget namn på aviseringen | `expo-notifications` | Expo Gos ikon och namn. |

`ios/` och `android/` skapas av Expo utifrån `app.json` och ska inte checkas in.

## Så fungerar morgonen

- Aviseringen är avslagen tills kunden slår på den i Dagens skor. Först då frågar telefonen om lov.
- Klockan sju de närmaste 30 morgnarna bokas i telefonen. De flyttas fram varje gång appen öppnas. Öppnas den inte på en månad tystnar den.
- Bara dagens avisering kan nämna vädret, och bara om appen eller bakgrundsjobbet har räknat om den före sju. Annars står det ”Titta vilka skor som passar i dag.”
- Android kan visa den några minuter sent. Exakta larm kräver ett särskilt tillstånd som appen inte ber om.
- På iOS byter widgeten till en neutral text vid midnatt. Android saknar tidslinje, så där står gårdagens text kvar tills appen eller bakgrundsjobbet har körts. Därför står veckodagen alltid med när widgeten föreslår ett par.

## Äggklockan i skovården

- Klockan räknar mot ett klockslag, så den stämmer även om appen stängs under tiden. En påbörjad guide glöms nästa dag.
- När den startar frågar telefonen om lov att skicka en avisering, om kunden inte redan har svarat. Utan lov säger sidan att man ska ha den öppen.
- Vården noteras bara när den gäller det skon väntar på, för `vardad` är ett enda datum för både kräm och impregnering.

## Vad som sparas i telefonen

Fotpass, hylla, svepta skor, påbörjad skovård, vald stad, eget väder och varukorgens exempelskor ligger i AsyncStorage. Egna skofoton ligger i appens mapp. Måtten, hyllan, svepen och skofotona skickas aldrig till servern. Ett foto man ställer skon i stannar i telefonen, och delas bara om kunden själv trycker på ”Spara eller dela bilden”. Staden skickas när vädret hämtas, och ett foto till AI-provningen bara när kunden trycker på knappen.

## Inte provat på en riktig telefon

GitHub bygger appen och går igenom den i en simulerad iPhone och en simulerad Android, med samma låtsasbutik som sajten (`telefonprov/`, `.github/workflows/telefoner.yml`). På iPhone går köpet genom Shopifys inbyggda kassa mot en låtsaskassa, och två prov visar vad som händer när kassan svarar med fel eller inte går att öppna. På Android går det genom webbläsaren. En simulator har ingen kamera, inga vibrationer och en annan fart. Det här återstår att prova:

- att lampan följer fingret i 60 bilder per sekund, helst på en äldre Android
- vibrationerna när lampan går in i foten, när en storlek väljs och när ett kort sveps
- att svepa ett kort, och att flytta, dra isär och vrida skon i Studion med riktiga fingrar
- att dela bilden från Studion (`react-native-view-shot` och `expo-sharing`). Knappen finns inte i webbläsaren.
- aviseringen när äggklockan är klar
- widgeten på hemskärmen, aviseringen klockan sju och bakgrundsjobbet
- kameran, bildväljaren och uppladdningen till Studion
- Shopifys kassa, som också kräver riktiga produkter
- övergången från listan till skosidan
- VoiceOver och TalkBack, och telefonens egen inställning för stor text
- att startbilden går över i första skärmen utan blink, och att bilder från Shopify kommer i rätt storlek
