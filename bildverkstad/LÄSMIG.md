# Bildverkstaden

Här blir fotomastrarna till webbplatsens bilder och filmer. Mastrarna är 4K till 5K och ligger inte i git, för de väger över en gigabyte. De finns kvar i Higgsfield, och jobbnumren nedan räcker för att hämta dem igen.

```bash
python3 -m venv .venv && .venv/bin/pip install opencv-python-headless numpy pillow
```

| Skript | Gör |
|---|---|
| `bilder.py <mapp>` | Alla stillbilder: färg, beskärning, röntgenton och storlek |
| `film.py <mapp>` | De två filmerna som följer skrollen (väggen och isär) |
| `loop.py <mapp> ut=in` | Filmerna som går runt: AV1 och HEVC i 4K, H.264 i HD |
| `skofarg.py` | Färgar om lädret i ett foto. Används för exempelskornas färger |

## Så blir filmerna skarpa i 4K utan att väga för mycket

Kameran står stilla i de två skrollfilmerna. Bildrutorna skickas därför små, och de finaste detaljerna hämtas ur stillbilderna i 4K som ändå visas före och efter. Under varje bildruta ligger två masker som säger var detaljerna ska läggas tillbaka. Webbläsaren gör det på grafikkortet, se `apps/webb/src/komponenter/filmgl.ts`.

## Ljuset

Hård sol från vänster, ungefär 50 grader upp. Svagt blått himmelsljus i skuggan. Kalkad vägg där putsen syns. Skon står på den blå sockeln eller på väggen. Röntgenbilden är tagen från exakt samma plats som dagsljusbilden.

## Mastrar

| Fil | Jobb |
|---|---|
| hero-a, rontgen-b | 7b10bbb6, f59a592c |
| hog-a, hog-r-b (stående) | 87c9230d, 4136ad05 |
| isar-hel, isar-b | 5b9f0b81, 1faa64a1 |
| isarhog-hel, isarhog-a | 2c8a2a8c, dd61b43b |
| steg-kullersten, -sno, -tra | 24458dcb, 6aa0123f, 0b3401c1 |
| steghog-kullersten, -sno, -tra | d94f4e79, edf3ab7e, c82c7f6c |
| ovan-a, ovan-sko, ovan-fot | 51574c8c, aa08b010, d7343a50 |
| regn, skovard, skovardhog | a5194c0c, c36d2264, e3199ea7 |
| hyllan, studio, fotpass | f548d61a, 547c01a8, 3fe1add4 |
| kat-sneakers, kat-kangor, kat-ballerinor | 25ba2fdc, bf12321b, 941ce0c2 |
| verkstad, konto, borta | 1c12a2e1, b49df443, 105901f2 |
| Filmer: vaggen-bred, vaggen-hog | 71ac7bf3, 7ace9e99 |
| Filmer: isar-bred, isar-hog | 51154203, ab0810d9 |
| Filmer: steg-kullersten, -sno, -tra | 04fd3ecf, e7048c30, 4331a028 |
| Filmer: steghog-kullersten, -sno, -tra | 3c52f28b, 690ff8cf, e138ac58 |
| Filmer: regn, skovard | 9e75a19a, 33800551 |

Bilderna är skapade med AI. Det står på sidan Om oss. När riktiga skor finns i lager ska produktbilderna bytas mot foton av de skorna.
