# Kardua, appen

Expo SDK 58, React Native 0.88. Fem flikar: Skor, Röntgen, Studion, Hyllan och Fråga. Dagens skor nås från Hyllan, från aviseringen och från widgeten.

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

`npm run bilder` gör om bilderna i `assets/bilder` från sajtens bilder. `npm run ikoner` ritar ikonerna ur logotypen i `@kardua/design`.

## Miljövariabler

| Namn | Vad den gör |
| --- | --- |
| `EXPO_PUBLIC_KARDUA_ADRESS` | Sajtens adress. Behövs för skor ur Shopify, väder, Studion och kassan. |

Utan den arbetar appen helt i telefonen: exempelskorna visas, man väljer vädret själv och Studion säger att den inte har öppnat.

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

## Vad som sparas i telefonen

Fotpass, hylla, vald stad, eget väder och varukorgens exempelskor ligger i AsyncStorage. Egna skofoton ligger i appens mapp. Måtten, hyllan och skofotona skickas aldrig till servern. Staden skickas när vädret hämtas, och ett foto till Studion bara när kunden trycker på knappen.

## Inte provat på en riktig telefon

Appen är byggd utan tillgång till telefon eller simulator. Skärmarna är granskade i webbläsaren, och paketen för iOS och Android går att packa. Det här återstår att prova:

- att lampan följer fingret i 60 bilder per sekund, helst på en äldre Android
- vibrationerna när lampan går in i foten och när en storlek väljs
- widgeten på hemskärmen, aviseringen klockan sju och bakgrundsjobbet
- kameran, bildväljaren och uppladdningen till Studion
- Shopifys kassa, som också kräver riktiga produkter
- övergången från listan till skosidan
- VoiceOver och TalkBack, och telefonens egen inställning för stor text
