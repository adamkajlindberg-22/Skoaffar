# Före lansering

Sajten är stängd för sökmotorer tills `KARDUA_OPPEN=1`.

## Det bara du kan göra

- [ ] Köp `kardua.se` och `kardua.eu`, och låt PRV eller ett ombud kontrollera namnet
- [ ] Välj leverantör: tar emot returer, lämnar innermått per storlek, material och tillverkarens kontaktuppgifter
- [ ] Beställ ett provpar och gör en testretur
- [ ] Bestäm vem som betalar returfrakten och vad den kostar, och skriv in det på Frakt och retur (`returfrakt` i `apps/webb/src/innehall`)
- [ ] Bestäm vilka länder ni skickar till. Skriv in det på samma sida och i svaret `fraga.arende.land`
- [ ] Skapa Shopify, Supabase, Resend och AI-kontona och lägg in nycklarna, se [nycklar.md](nycklar.md)
- [ ] Bestäm vilken Shopify-butik som är Karduas och se till att den är aktiv. Resten är förberett, se [skor-i-shopify.md](skor-i-shopify.md).
- [ ] Fyll i företagets uppgifter
- [ ] Låt en jurist läsa Köpvillkor, Integritet och Ångra. Texterna är utkast. Kontrollera särskilt löftena: 30 dagars öppet köp, fri retur vid fel och att ni följer ARN.
- [ ] Teckna biträdesavtal med Shopify, Supabase, Resend, Anthropic, FASHN och fal, och gör en konsekvensbedömning för Studion
- [ ] Bestäm appens id. Koden använder `se.kardua.app`. Det går inte att ändra efter att appen har släppts.

## Prov med riktiga nycklar

De här delarna är byggda och testade mot låtsassvar, men har aldrig körts mot den riktiga tjänsten:

- [ ] Läsa skor och varukorg från Shopify, och ett riktigt köp med Klarna och Swish
- [ ] Logga in med kod, och att hyllan följer med till en annan enhet
- [ ] Studion med FASHN, och med fal när FASHN är avstängt
- [ ] Fråga med Claude: 50 testfrågor utan att en slutsåld sko föreslås
- [ ] Att taken stoppar anrop
- [ ] Ångra: kvittot kommer som mejl
- [ ] Vädret från MET Norway
- [ ] Appen på en riktig iPhone och en äldre Android: lampan, vibrationer, widget, avisering, kamera och köp

## Sist

- [ ] Ta bort exempelskorna ur Shopify och se till att `KARDUA_PROVKOP` är tom
- [ ] Byt exempelfilmen på startsidan mot en sko ur sortimentet
- [ ] Be någon som aldrig sett sajten mäta fötterna på under tre minuter
- [ ] Sätt `KARDUA_OPPEN=1`
