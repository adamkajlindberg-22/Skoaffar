# Beslut i bygget

| Beslut | Varför |
|---|---|
| Sajten i Next.js, appen i Expo, delad kod i `paket/` | Samma uträkning och samma texter överallt. Appen ligger utanför arbetsytan eftersom den har en annan version av React. |
| Exempelbutik när Shopify saknas | Allt går att visa och prova. Skorna är märkta som exempel och går aldrig att betala. |
| Exempelskor i Shopify har fältet `exempel` | Annars skulle sajten visa dem som riktiga skor. De går bara att betala i ett provköp (`KARDUA_PROVKOP=1`) och försvinner när sajten öppnar. |
| En uppgift som saknas blir tom, aldrig gissad | Regeln i planen. `paket/shopify/test/storefront.test.ts` vaktar den. |
| Fotpass, hylla och svep ligger i webbläsaren tills man loggar in | Allt går att använda utan konto. Vid inloggning slås enheterna ihop, se `lib/slaihop.ts`. |
| Ingen kakruta | Sajten sparar bara det som behövs för att fungera. Läggs statistik eller annonser till måste man få säga nej lika lätt som ja. |
| Studion sparar varken fotot eller resultatet | Strängare än planens 24 timmar, och enklare att lova. Platsdata tas bort innan fotot skickas vidare. |
| Fotomätningen är inte byggd | Planen kräver ett test på 30 personer först. Linjalen är huvudvägen. |
| Filmerna går runt i 4K som AV1 och HEVC, annars HD | Telefonen eller datorn väljer den skarpaste fil den spelar utan att hacka. |
| Miljöfotona visas i upp till 5120 punkter | Mastrarna räcker till det, och en 5K-skärm visar skillnaden. Telefonen får ett eget utsnitt på 2160. |
| Filmerna får fotots skärpa där inget rör sig | Uppskalad film blir vaxig. `bildverkstad/skarp.py` hämtar läderytan och stygnen ur fotot. |
| Skrollfilmerna är stillbilder i 4K plus små bildrutor | Kameran står still, så detaljerna läggs tillbaka på grafikkortet. Se `bildverkstad/LÄSMIG.md`. |
| Telefoner får egna utsnitt av miljöerna | Lika skarpt men en tredjedel så tungt. |
| Startsidans film visar exempelskon Omväg | Byts när den första riktiga skon är fotad. |
| Visningen på GitHub Pages byggs ur samma kod, utan server | Sajten går att öppna med en länk. `apps/webb/visning` byter bara ut det som kräver Next eller en server. Samma bygge utan `KARDUA_PAGES=1` ryms på claude.ai. |
