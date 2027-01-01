# Vad som är provat

Allt i listan har körts mot en låtsasbutik med 255 stökiga leverantörsskor, låtsastjänster i stället för Shopify, konto, databas, mejl, AI och väder. Sajten är provad i Chrome, Firefox och Safari, i dator- och telefonstorlek. Appen är provad i en simulerad iPhone och en simulerad Android. **Inget är kört mot de riktiga tjänsterna eller på en riktig telefon.** Det står sist här, och i [fore-lansering.md](fore-lansering.md).

Testerna körs av sig själva på GitHub vid varje ändring. Går något sönder blir ändringen röd.

| Kontroll | Vad den gör |
|---|---|
| `kontroll.yml` | Alla tester i Chrome, servern, appens kod, och varje sida i versionen på GitHub Pages |
| `motorer.yml` | Samma tester i Safaris och Firefox egna motorer |
| `safari.yml` | Ett köp i Safari på en simulerad iPhone |
| `telefoner.yml` | Appen byggd på riktigt, i en simulerad iPhone och en simulerad Android |

## Så gick det till

Varje sak provades på samma sätt:

1. Med riktigt stökig data: ingen sko, en sko, 255 skor, luckor i uppgifterna, långa namn, udda foton.
2. Som när butiken är öppen: inga exempelskor och inga ord om exempel får synas.
3. När något är fel: tjänsten svarar inte, svarar långsamt eller säger nej.
4. I telefon, platta och dator, med tangentbord och med dubbel textstorlek, på svenska och engelska.
5. Med ett test som säger till om det går sönder igen.

## Butiken

| Del | Provat | Test |
|---|---|---|
| Skorna från Shopify | Fält som saknas, fel skrivna eller tomma. Pris per storlek, rea, slutsålda, färger av samma modell. Ändringar i Shopify syns direkt | `paket/shopify/test/storefront.test.ts`, `e2e-prov/efter.spec.ts` |
| Listorna och filtren | Rätt antal, ordning efter pris, Visa fler, filter som går att ta bort ett i taget | `e2e-prov/butik.spec.ts` |
| Sökningen | Alla 255 skor hittas på sitt namn. Meningar, färg, pris, storlek, stavfel | `paket/shopify/test/sok.test.ts` |
| Skosidan | Långa namn, utan mått, utan lampbild, slutsåld, pris per storlek, borttaget foto | `e2e-prov/butik.spec.ts`, `e2e/skon.spec.ts` |
| Varukorgen och kassan | Lägga i, byta storlek, ångra, slutsåld i korgen, bara två par kvar, inloggad i kassan | `e2e-prov/korg.spec.ts`, `e2e-prov/drift.spec.ts` |
| En nästan tom butik | Varje sida öppnas med ingen och med en enda sko | `e2e-prov/fa.spec.ts` |

## Efter köpet

| Del | Provat | Test |
|---|---|---|
| Tacksidan | Visar när skorna kommer. Påstår aldrig ett köp som inte finns | `e2e-prov/korg.spec.ts` |
| Ångra | Hela köpet eller ett par. Kvitto med tid på sidan och i mejl, på kundens språk | `e2e-prov/efter.spec.ts` |
| Reklamation | Går att hitta från varje sida och säger vad man ska göra | `e2e-prov/efter.spec.ts` |
| Säg till när storleken finns | Ett mejl när den kommer, sedan tas adressen bort | `e2e-prov/efter.spec.ts` |
| Kontot | Logga in, sparat på två enheter samtidigt, borttaget på den ena är borta på den andra, ordrar, hämta ut, radera, logga ut | `e2e-prov/konto.spec.ts` |

## Verktygen

| Verktyg | Provat med leverantörsskor | Test |
|---|---|---|
| Hjälp mig välja | 112 kombinationer av svar i sex bredder. Förslaget går alltid att köpa | `e2e-prov/verktyg.spec.ts`, `e2e/valj.spec.ts` |
| Fotpasset | Orimliga mått, flera personer, räkna från en sko i butiken | `e2e-prov/verktyg.spec.ts`, `e2e/vems.spec.ts` |
| Skoröntgen, Jämför | Söka fram en sko långt ner, skor utan mått döms aldrig | `e2e-prov/verktyg.spec.ts` |
| På golvet | Kod på datorn, fil i rätt längd till iPhone. Kräver en 3D-modell av skon | `e2e/nya.spec.ts` |
| Studion | Utan 3D-modell är den ett provrum. Samtycke krävs, kvoten syns | `e2e-prov/verktyg.spec.ts` |
| Fråga | AI:n får bara föreslå skor som finns. Är den nere svarar vår egen sökning | `e2e-prov/verktyg.spec.ts`, `e2e/svar.spec.ts` |
| Matcha | Förslag ur hela sortimentet, färg ur ett foto som aldrig skickas | `e2e-prov/verktyg.spec.ts`, `e2e/matcha.spec.ts` |
| Svep, Önskelistan | En hel omgång, nya skor nästa gång, delad lista med rätt storlek | `e2e-prov/verktyg.spec.ts`, `e2e/kontot.spec.ts` |
| Skohyllan, Dagens skor, Packa, Ditt skoår | Köpta skor med leverantörens foto, också när fotot har tagits bort | `e2e-prov/verktyg.spec.ts` |
| Provrundan, Snörningen, Skovård, Laga | Varje väg till ett svar, och ett nästa steg efter | `e2e/hemma.spec.ts`, `e2e/nya.spec.ts` |

## När något är fel

| Händelse | Kunden ser |
|---|---|
| Shopify svarar inte | Korgen ligger kvar, sidorna går att läsa, kassan säger att den inte svarar |
| Shopify svarar långsamt | ”Lägger i varukorgen” och ”Öppnar kassan”. Korgen ser aldrig tom ut |
| Appen: kunden betalar i webbläsaren, eller telefonen stänger appen under betalningen | Skorna ställs på hyllan när kunden är tillbaka. Beskedet kommer en gång |
| Kontot svarar inte | ”Kontot går inte att nå just nu”. Kunden är fortfarande inloggad när det svarar igen, och det går alltid att logga ut och handla |
| Databasen svarar inte | Ett besked inom åtta sekunder, aldrig en evig väntan |
| AI:n svarar inte | Fråga svarar med vår egen sökning. Studion säger att det inte gick och att ingen bild har dragits |
| Vädret går inte att hämta | Kunden väljer vädret själv |
| Leverantören tar bort ett foto | Skon står i sin kartong |
| Webbläsaren kan inte spara | Sidan säger till |
| Långsam telefon | Tryck, foton, text och skickade formulär från innan sidan har vaknat följer med. Ett tryck medan fotot görs klart väntar in fotot, och Visa fler räknas även innan alla skor har kommit |

## Servern

Spärr per IP-adress, kvot per kund och tak per dygn. Främmande sidor kan inte använda våra verktyg. För stora och trasiga meddelanden stoppas. Uppladdade foton rensas på plats och tid. Meddelanden från Shopify måste vara signerade. Se `apps/webb/test/server.test.ts` och [drift.md](drift.md).

## Appen

Byggd för iPhone och Android, och provad i båda simulatorerna och i webbläsare mot samma låtsasbutik: alla skärmar, hela köpet från korgen genom en låtsaskassa till ”På väg” på hyllan, kassan som svarar med fel, utan nät, långsamt nät, borttagna foton och trasiga sparade uppgifter. Se [appen.md](appen.md).

## Inte provat

- Riktiga Shopify, Klarna, Swish, Supabase, Resend, Claude, FASHN, fal och MET Norway
- En riktig iPhone eller Android, både sajten och appen
- Kameran i På golvet, och aviseringar i appen
- Skärmläsare med en person som använder en till vardags. Den automatiska kontrollen är godkänd
- Om råden stämmer på riktiga fötter. Uträkningen är testad, men ingen har provat skorna
