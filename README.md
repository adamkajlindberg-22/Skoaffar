# Kardua

Skobutik på nätet med tio sorters skor, från gummistövlar till pumps, och sexton verktyg som visar hur de sitter på just dina fötter. Sajt och app, på svenska och engelska.

![Startsidan på dator](docs/bilder/start.jpg)

## Titta på sajten

**[adamkajlindberg-22.github.io/Skoaffar](https://adamkajlindberg-22.github.io/Skoaffar/)**, i mobilen eller på datorn.

Sidan byggs om av sig själv när något läggs på `main`, se `.github/workflows/pages.yml`. Den är samma sajt, byggd ur samma kod men utan server (`apps/webb/visning`). Den riktiga butiken behöver en server och får enligt GitHubs regler inte drivas på Pages.

Utan nycklar visas exempelbutiken, som inte går att handla i. Alla sexton verktyg fungerar ändå: Hjälp mig välja, Fotpasset, Skoröntgen, Matcha, Jämför, Svep, Fråga, På golvet, Studion, Provrundan, Skohyllan, Dagens skor, Snörningen, Packa, Skovård och Laga. De är samlade på sidan Verktyg.

![Skoväggen med alla sorter, på dator](docs/bilder/utbud.jpg)
![Regnet, på dator](docs/bilder/regn.jpg)
![En produktsida](docs/bilder/produkt.jpg)
![Sex sidor i mobilen](docs/bilder/mobil.jpg)

## På egen dator

```bash
npm install
npm run dev
```

Öppna http://localhost:3000.

| Läs | Om |
|---|---|
| [Hela planen](https://claude.ai/artifact/V7XuMJX3PGnhiFd9hsJ3M4) (kräver inloggning) | Varumärke, design och byggplan |
| [paket/design/logga](paket/design/logga) | Loggan som SVG, för ljus och mörk botten, i svart och i vitt |
| [docs/nycklar.md](docs/nycklar.md) | Vilka nycklar som behövs och var de läggs in |
| [docs/skor-i-shopify.md](docs/skor-i-shopify.md) | Hur en sko läggs in |
| [docs/fore-lansering.md](docs/fore-lansering.md) | Vad som återstår före lansering |
| [docs/klart.md](docs/klart.md) | Vad som är provat, sak för sak |
| [docs/drift.md](docs/drift.md) | Hur sajten läggs upp, sköts och återställs |
| [docs/appen.md](docs/appen.md) | Appen till App Store och Google Play |
| [docs/passform.md](docs/passform.md) | Hur passformen räknas |
| [docs/beslut.md](docs/beslut.md) | Val i bygget och varför |
| [apps/app/README.md](apps/app/README.md) | Appen |
| [bildverkstad/LÄSMIG.md](bildverkstad/LÄSMIG.md), [3d/README.md](3d/README.md) | Bilder, filmer och 3D |
