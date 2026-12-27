# Kardua

Skobutik på nätet som visar hur skon sitter på dina fötter innan du köper den. Sajt och app, på svenska och engelska.

![Startsidan på dator](docs/bilder/start.jpg)

## Titta på sajten

Öppna [Kardua](https://claude.ai/artifact/G8JCZCtM6KevGCGFNGK1hU). Den fungerar i mobilen och på datorn. Bara grundaren kan se den, inloggad på claude.ai.

Länken visar samma sajt, byggd med samma kod, men utan server. `npm run visning -w @kardua/webb` bygger den till `apps/webb/.visning`. En sida på claude.ai rymmer 512 filer och 256 MB, så filmerna finns där i HEVC och HD men inte i AV1.

Sajten med server går att starta i en Codespace: **Code**, **Codespaces**, **Create codespace**. Stäng av den efteråt, för gratistimmarna är 60 i månaden.

Utan nycklar visas exempelbutiken, som inte går att handla i.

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
| [docs/nycklar.md](docs/nycklar.md) | Vilka nycklar som behövs och var de läggs in |
| [docs/skor-i-shopify.md](docs/skor-i-shopify.md) | Hur en sko läggs in |
| [docs/fore-lansering.md](docs/fore-lansering.md) | Vad som återstår före lansering |
| [docs/passform.md](docs/passform.md) | Hur passformen räknas |
| [docs/beslut.md](docs/beslut.md) | Val i bygget och varför |
| [apps/app/README.md](apps/app/README.md) | Appen |
| [bildverkstad/LÄSMIG.md](bildverkstad/LÄSMIG.md), [3d/README.md](3d/README.md) | Bilder, filmer och 3D |
