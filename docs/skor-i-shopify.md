# Så läggs en sko in i Shopify

Kardua läser produktens namn, beskrivning, pris, bilder och storlekar, plus fälten nedan. Alla fält ligger i namnrymden `kardua` och måste vara läsbara för Storefront API. Saknas ett fält säger sidan att uppgiften saknas. Den gissar aldrig.

Varje variant ska ha ett alternativ som heter **Storlek** med EU-storleken, till exempel `42` eller `42,5`.

| Fält | Krävs | Exempel |
|---|---|---|
| `skotyp` | Ja, annars visas inte skon | `sneaker`, `kanga`, `stovel`, `loafer`, `finsko`, `ballerina`, `pump`, `lopsko`, `sandal`, `toffla`. Avgör sorten i menyn och hur mycket luft tån ska ha. |
| `innermatt` | För att kunna säga om den sitter | `{"42":{"langd":280,"bredd":101,"kalla":"leverantor"}}` i millimeter. `kalla` är `leverantor`, `uppmatt` (ni har mätt själva) eller `tabell`. |
| `material_ovandel`, `material_foder`, `material_yttersula` | Ja, enligt lag | `lader`, `mocka`, `textil`, `gummi`, `vaxad_bomull`, `annat` |
| `tillverkare`, `ansvarig_eu` | Ja, enligt lag | `{"namn":"…","adress":"…","epost":"…"}` |
| `leveransdagar` | För leveransdag och filter | `[5,9]` |
| `lagsta_pris_30` | När priset är sänkt | `999` |
| `last` | | `smal`, `normal`, `bred` |
| `farggrupp` | När samma modell finns i flera färger som egna produkter | `omvag`. Samma ord på alla färgerna, så går det att byta mellan dem på skons sida. |
| `farg` | | `konjak`, `vit`, `svart`, `brun`, `vinrod`, `marin`, `gra`, `gron`, `beige` |
| `klackhojd` | | `25`, i millimeter |
| `underlag`, `vader` | | `gata`, `kullersten`, `gras`, `sno`, `inne` och `torrt`, `regn`, `slask`, `minusgrader`, `varme`. Skrivs `["gata","gras"]`. |
| `material_snoren`, `skovard` | | `textil` och `["kram"]`, där texten är vårdvarans handle i Shopify |
| `modell_dag`, `modell_rontgen` | För lampan | Två bildfiler med samma plats och beskärning. Saknas de visas bara fotot. |
| `fri_bild` | För Studion, Skohyllan och Packa | Skon ensam från sidan, tån åt höger, frilagd med genomskinlig bakgrund (PNG eller WebP). Saknas den visas fotot i stället. |
| `granser` | När minst 20 kunder har svarat på "Hur satt den?" | `[11,16]`, se [passform.md](passform.md) |

**Flera färger i samma produkt** går också bra. Har produkten ett alternativ som heter Färg blir varje färg en egen sko på sajten. Skriv färgens namn i bildernas alt-text, så hamnar rätt foto på rätt färg.

**Olika pris per storlek** visas på storleken. På kortet står det lägsta pris som går att köpa.

**Foton på vit botten** från leverantören fungerar. Sajten känner igen dem och ställer skon på butikens egen bakgrund. Blanda gärna in ett foto i miljö, så att sidan inte blir enformig.

**Omdömen** läses ur Shopifys egna fält `reviews.rating` och `reviews.rating_count`, som omdömesapparna fyller i. Släpp bara in omdömen från kunder som har köpt skon, och berätta på sajten hur ni kontrollerar det. Så säger lagen.

**Engelska:** översätt namn, produkttyp, beskrivning och bildernas alt-text i Shopify. Översätt aldrig adressen (handle), då hittar sajten inte skon. Översätt inte heller alternativet Färg eller värdena i fälten, till exempel skotyp. Färgens namn blir en del av skons adress. Sajten översätter dem själv, och `npm run koll` säger till om något har blivit översatt ändå.

En sort syns i menyn, i sökrutan och på startsidans skovägg så fort det finns en sko i den, och försvinner när den sista är borta. Gummistövlar är `stovel` med `material_ovandel` satt till `gummi`.

**Röntgenbilden ska visa just den skon.** Lägg bara in `modell_rontgen` när bilden är gjord efter skons riktiga delar, till exempel om sulan är sydd eller limmad. Saknas den visar sidan fotot utan lampa. Fotot och röntgenbilden ska vara kvadratiska, tagna från sidan och beskurna exakt lika. Bilden uppifrån behöver du inte göra: den väljs efter sorten.

En vårdvara är en vanlig produkt i en samling med handtaget `skovard`. Den har fältet `for_material`, till exempel `["lader"]`.

Bild 1 är skon ensam från sidan, helst kvadratisk. Den visas också i luppen, så den ska vara minst 3000 punkter bred. Är den så bred att skon klipps i listorna väljer sajten nästa foto där hela skon syns. Bild 2 är paret. Bild 3 till 5 är närbilder, till exempel tån, snörena och hälen. Texten under dem är bildens alt-text i Shopify, så skriv vad bilden visar. Högst 5000 punkter breda och 20 MB.

## Förberett, men inte inlagt

`paket/shopify/src/upplagg.ts` beskriver allt som ska in i butiken, och `upplagg.json` är det som skickas. Testet håller filerna lika. Ändra koden och kör `npx vitest run paket/shopify -u`.

- **21 fält** med svenska namn, hjälptexter och färdiga val. Alla går att läsa för sajten.
- **4 exempelskor**: Omväg (med lampa), Backe, Torg och Trapp (saknar innermått). Bilderna finns redan i `apps/webb/public/bilder`.

Exempelskorna läggs in som utkast, med `exempel-` först i adressen och fältet `exempel` på. Då märks de på sajten, hålls borta från sökmotorer, går inte att betala och försvinner när `KARDUA_OPPEN=1`. Inget lagersaldo hittas på: storleken som visas som slut räknas men har inget saldo.

## Ordningen

1. Butiken är aktiv och har svenska kronor.
2. Kontrollera att inget med samma namn redan finns: fält i namnrymden `kardua` och produkter som börjar på `exempel-`.
3. Skapa fälten.
4. Ladda upp bilderna och skapa skorna som utkast. Lägg in de engelska texterna om engelska är påslaget i butiken.
5. Installera kanalen Headless, skapa en storefront och lägg in nycklarna, se [nycklar.md](nycklar.md). Den behöver få läsa produkter, lager och varukorg.

Sajten ser inte utkast. För ett provköp behövs dessutom:

1. Sätt Shopifys betalningar i testläge.
2. Gör de fyra skorna aktiva, bara i kanalen Headless.
3. Sätt `KARDUA_PROVKOP=1` och gör köpet med ett testkort.
4. Ta bort `KARDUA_PROVKOP` och gör skorna till utkast igen.
