# Nycklar och var de läggs in

Allt fungerar utan nycklar, men då visas exempelbutiken och de delar som saknar sin nyckel säger att de inte har öppnat. Du kan lägga in en i taget.

Kör `npm run koll` när du har lagt in något. Den säger vad som saknas och vad som måste rättas innan butiken öppnar, även i Shopify och databasen. Den ändrar inget och skriver aldrig ut en nyckel.

**Var:** på din dator i filen `apps/webb/.env.local` (kopiera `.env.example`). På servern i värdtjänstens inställningar, till exempel Vercel → projektet → Settings → Environment Variables. Lägg aldrig en nyckel i chatten, i koden eller i appen.

## Sajten

| Namn | Vad | Var den kommer ifrån |
|---|---|---|
| `KARDUA_ADRESS` | `https://kardua.se`, utan snedstreck på slutet | Din domän |
| `KARDUA_HEMLIGHET` | Minst 32 slumpade tecken. Krypterar inloggningen. Byts den loggas alla ut. | Kör `openssl rand -base64 48` |
| `KARDUA_IP_HUVUD` | Bara om sajten inte ligger på Vercel. Namnet på raden där värden skriver kundens IP-adress. | Värdens hjälpsidor |
| `KARDUA_OPPEN` | `1` när sökmotorer får visa sajten. Lämna tom till lanseringen. | Du |
| `KARDUA_BOLAG`, `KARDUA_ORGNR`, `KARDUA_POSTADRESS`, `KARDUA_KUNDMEJL`, `KARDUA_TELEFON` | Uppgifter som lagen kräver. Saknas de säger sidan det. | Bolagsverket |

## Shopify: riktiga skor, köp och inloggning

| Namn | Vad | Var |
|---|---|---|
| `SHOPIFY_DOMAN` | `dittnamn.myshopify.com` | Shopify Admin |
| `SHOPIFY_STOREFRONT_PRIVAT` | Privat nyckel till Storefront API | Kanalen Headless → din storefront → Storefront API |
| `SHOPIFY_KUNDKLIENT` | Client ID till Customer Account API | Samma ställe → Customer Account API |
| `SHOPIFY_KUNDHEMLIGHET` | Bara om du väljer en konfidentiell klient | Samma ställe |
| `SHOPIFY_WEBHOOKHEMLIGHET` | Gör att ändringar i Shopify syns direkt och att kunder får veta när en storlek finns igen | Settings → Notifications → Webhooks. Nyckeln står längst ner på sidan. |
| `KARDUA_PROVKOP` | `1` släpper fram exempelskor till kassan. Bara när betalningarna står i testläge. Gäller inte när `KARDUA_OPPEN=1`. | Du |

Fyll i de här adresserna i Customer Account API: **Callback** `https://kardua.se/api/konto/klar`, **Logout** `https://kardua.se/sv/konto` och `https://kardua.se/en/account`. Shopify godtar bara https, så inloggningen går att prova först när sajten ligger på en riktig adress.

Skapa tre webhooks på samma sida som nyckeln, i formatet JSON och med adressen `https://kardua.se/api/shopify`: **Product creation**, **Product update** och **Product deletion**. Finns **Product variant back in stock** i listan tar du den också. Utan webhooks hämtas skorna var tionde minut, och Säg till visas inte.

Varje sko behöver fälten i [skor-i-shopify.md](skor-i-shopify.md). Exempelbutiken visas tills minst två skor är klara.

## Supabase: fotpass, hylla, ångerköp och kvoter

| Namn | Vad |
|---|---|
| `SUPABASE_URL` | Projektets adress |
| `SUPABASE_HEMLIG_NYCKEL` | Den hemliga nyckeln (secret). Används bara på servern. |

Välj ett projekt i EU. Slå på tillägget `pg_cron` under Database → Extensions och kör sedan `supabase/migrations/20261201000000_grund.sql` i SQL Editor. Då städas gamla uppgifter varje natt. Slår du på `pg_cron` efteråt kör du `select cron.schedule('stada', '17 3 * * *', 'select public.stada()');`.

## AI

| Namn | Vad | Vad den gör |
|---|---|---|
| `ANTHROPIC_API_KEY` | Claude | Fråga och granskning av foton |
| `FASHN_API_KEY` | FASHN | Studion: byter skor i fotot |
| `FAL_KEY` | fal | Studion: andra platser, och reserv när FASHN inte svarar |
| `KARDUA_FRAGETAK`, `KARDUA_STUDIOTAK` | Högsta antal per dygn för hela sajten. Utan värde gäller 1000 och 200. | Stoppar kostnaden |

Studion och Fråga med AI kräver också Supabase, eftersom kvoterna räknas där. Lägg dessutom ett kostnadstak hos varje leverantör. Utan Claude svarar Fråga med Karduas egen sökning.

## Mejl och väder

| Namn | Vad |
|---|---|
| `RESEND_API_KEY`, `KARDUA_AVSANDARE` | Skickar kvittot när någon ångrar ett köp, och beskedet när en storlek finns igen. Avsändaren skrivs `Kardua <hej@kardua.se>` och domänen måste vara verifierad i Resend. |
| `KARDUA_VADERKONTAKT` | Namn och en adress där vädertjänsten MET Norway når er, till exempel `kardua.se hej@kardua.se`. De kräver det. Utan den väljer kunden vädret själv. |

## Appen

`EXPO_PUBLIC_KARDUA_ADRESS` är sajtens adress. Allt som börjar på `EXPO_PUBLIC_` går att läsa i den färdiga appen, så lägg aldrig en nyckel där.
