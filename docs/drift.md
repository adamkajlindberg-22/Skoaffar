# Driften

## Var sajten ska ligga

Sajten behöver en värd som kör Next.js med Node 22. Den går inte att driva på GitHub Pages, som bara är till för att visa upp den.

Koden är gjord så att den passar på Vercel utan ändringar. Välj ett abonnemang som får användas för handel, gratisnivån får det inte. Jämför priserna innan du bestämmer dig. En annan värd fungerar också, om den klarar det här:

| Krav | Varför |
|---|---|
| Svar som tar upp till 180 sekunder | Studion väntar på AI-bilden |
| Uppladdning på minst 4 MB | Foton till Studion och Fråga |
| HTTP/2 eller nyare | Utan det hämtas bara sex saker åt gången, och ett tryck på en sko får vänta i kö bakom bilderna. Uppmätt: nästan 5 sekunder i stället för 0,2 när bilderna är nya. Vercel och de flesta andra har det. |
| En egen rad i begäran med kundens IP-adress | Spärren mot missbruk. På Vercel hittas den av sig själv. Hos andra skriver du radens namn i `KARDUA_IP_HUVUD`, till exempel `cf-connecting-ip` bakom Cloudflare. |
| Serverdelen i EU | Kundernas uppgifter. På Vercel: Settings → Functions → Region → Stockholm. |

## Lägga upp

1. Koppla värden till projektet på GitHub, grenen `main`. Mappen är `apps/webb`. Slå på att filer utanför mappen får läsas, eftersom `paket` ligger bredvid.
2. Lägg in inställningarna från [nycklar.md](nycklar.md). Lämna `KARDUA_OPPEN` tom.
3. Peka domänen dit. Vänta tills `https://` fungerar.
4. Kör `npm run koll` på din dator med samma inställningar i `apps/webb/.env.local`.
5. Gå igenom [fore-lansering.md](fore-lansering.md).
6. Sätt `KARDUA_OPPEN=1` och lägg upp igen.

Ligger sajten på en testadress först får inga riktiga kundnycklar användas där.

## Vad som händer av sig själv

- **Tester:** varje ändring på GitHub körs igenom `Kontroll`: typer, uträkningar, appen, hela sajten i webbläsare och provbutiken med 240 skor. Blir något rött, lägg inte upp ändringen. Hos värden går det att kräva att `Kontroll` är grön först.
- **Skorna:** Shopify hör av sig när något ändras. Annars hämtas de var tionde minut. Slutar Shopify svara ligger de senaste skorna kvar, även om felet kommer precis när något har ändrats. Då svarar sajten 503, och Shopify hör av sig igen senare.
- **Städning:** gamla kvoter, bevakningar och ångrade köp tas bort varje natt i databasen.

## Titta till

| När | Vad |
|---|---|
| Varje dag de första veckorna | Mejlen till kundtjänst. Ett ångrat köp ska besvaras och pengarna vara tillbaka inom 14 dagar. |
| Varje vecka | Värdens logg. Sök efter `Studion:`, `Fråga:` och `bevakning`. Enstaka rader är normalt, många i rad betyder att en tjänst ligger nere. |
| Varje vecka | Kostnaden hos Anthropic, FASHN och fal. Taken `KARDUA_FRAGETAK` och `KARDUA_STUDIOTAK` stoppar den på vår sida, men sätt ett tak hos dem också. |
| Varje vecka, och när nya skor läggs in | `npm run koll`. Den säger också till om ett ångrat köp aldrig kom fram till er mejl. |
| En gång i kvartalet | Uppdatera paketen: `npm outdated`, höj, och låt `Kontroll` gå igenom |

## När något går fel

| Det här händer | Det här ser kunden | Det här gör du |
|---|---|---|
| Shopify svarar inte | Skorna finns kvar. Varukorgen säger att den inte går att hämta och att inget är borta. | Titta på shopifystatus.com. Det går över av sig självt. |
| Databasen svarar inte | Allt sparas i webbläsaren. Kontot säger att det inte gick att spara. | Titta i Supabase. Ångrade köp kommer ändå som mejl till er. Kundens webbläsare försöker spara igen av sig själv när det fungerar. |
| Mejlen går inte i väg | Ångra säger att köpet är ångrat men att kvittot inte kom. | Titta i Resend. Skicka kvittot för hand. Raden i tabellen `angra` har `kvitto_skickat` satt till falskt. Kom mejlet till er inte heller i väg står `meddelat` som falskt. Svara kunden och sätt den till sant. |
| AI:n svarar inte | Fråga svarar med vår egen sökning. Studion säger att det inte gick, och bilden dras inte från kvoten. | Titta hos leverantören. |
| En ändring blev fel | | Gå tillbaka till den förra versionen hos värden. På Vercel: Deployments → den förra → Promote. Det tar några sekunder. |
| En nyckel har läckt | | Skapa en ny hos tjänsten, byt den hos värden, lägg upp igen och ta bort den gamla. Byts `KARDUA_HEMLIGHET` loggas alla kunder ut, inget annat händer. |
| Personuppgifter har läckt | | Anmäl till Integritetsskyddsmyndigheten inom 72 timmar. Prata med juristen direkt. |

## Säkerhetskopior

- **Koden** ligger på GitHub med hela historiken.
- **Databasen:** kontrollera att din nivå hos Supabase har dagliga kopior och prova en gång att läsa tillbaka en till ett tomt projekt.
- **Skorna och ordrarna** ligger i Shopify. Exportera produkterna som fil innan du ändrar många på en gång.
