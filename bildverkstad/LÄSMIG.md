# Bildverkstaden

Här blir fotomastrarna till webbplatsens bilder och filmer. Mastrarna är 4K till 5K och ligger inte i git, för de väger över en gigabyte. De finns kvar i Higgsfield, och jobbnumren nedan räcker för att hämta dem igen.

```bash
python3 -m venv .venv && .venv/bin/pip install opencv-python-headless numpy pillow
```

| Skript | Gör |
|---|---|
| `bilder.py <mapp>` | Alla stillbilder: färg, beskärning, röntgenton och storlek |
| `film.py <mapp>` | De två filmerna som följer skrollen (väggen och isär) |
| `bredda.py <mapp> ut=bred+bred4k+original` | Gör ett kvadratiskt foto brett och behåller originalets skärpa i mitten. Regnet görs så: `regn-fardig=regn-bred+regn-bred-4k+regn` |
| `skarp.py <mapp> ut=film+foto` | Lägger fotots skärpa i en film där kameran står still. Kör före `loop.py` |
| `loop.py <mapp> ut=in` | Filmerna som går runt: AV1 och HEVC i 4K, H.264 i HD |
| `apps/webb/skript/telefon.mjs` | Telefonens utsnitt av miljöerna. Kör om när en miljö eller dess fokus ändras. |
| `logga.py` | Loggan, appikonens k och flikens k. De färdiga filerna ligger i `paket/design/logga`. Kör `npm run ikoner` i `apps/webb` och `apps/app` efteråt |
| `matcha.py` | Fotot till Matcha: kontoret med vita byxor och fyra olika skor, masken som byxorna färgas genom, tygprovet och de tre färdiga exemplen |
| `skofarg.py` | Färgar om lädret i ett foto. Används för exempelskornas färger |
| `skovagg.py <mapp>` | Skoväggen med alla sorter. Rättar mastern för hand: egna sneakers i stället för tre som såg ut som ett känt märke. Bygger också den stående väggen för telefonen (`skovagg-telefon`): fyra hyllor klippta ur samma foto. Här står också var varje sko finns och masken som friställer den |
| `hylla_kort.py <mapp> <modell.pth> [sko…]` | Förstorar skorna ur skoväggen fyra gånger med Real-ESRGAN, som är gratis och körs på egen dator (cirka 45 sekunder per sko). `bilder.py <mapp> vaggen` gör sedan korten och de friställda bilderna |
| `genomlys_fot.py` | Lyfter foten ur den riktiga röntgenbilden av sneakern, så att den går att ställa i andra skor. Kräver scipy |
| `genomlys.py <mapp> [sko…]` | Genomlyser skorna från skoväggen från sidan, ur fotona och måtten. Varje sko har sina egna linjer: spikar, gelenk, dragkedja, kork. Körs efter `hylla_kort.py` |
| `genomlys_ovan.py <mapp> [sort…]` | Varje sort genomlyst uppifrån, i skala. Skriver också konturerna som står i `paket/design/src/banor.ts` |
| `konturer.py` | Handritade linjer runt skorna i originalen. De avgör vad som är läder, så att snören, sula och bakgrund aldrig byter färg |

## Så blir filmerna skarpa i 4K utan att väga för mycket

Kameran står stilla i de två skrollfilmerna. Bildrutorna skickas därför små, och de finaste detaljerna hämtas ur stillbilderna i 4K som ändå visas före och efter. Under varje bildruta ligger två masker som säger var detaljerna ska läggas tillbaka. Webbläsaren gör det på grafikkortet, se `apps/webb/src/komponenter/filmgl.ts`.

## Filmerna som går runt

`loop.py` läser hur filmen ska gå runt efter namnet: `@ton` tonar ihop slut och början, `@fram-bak` spelar filmen baklänges tillbaka och `@en` spelar den en gång. Utan tillägg söker skriptet upp två rutor där steget är likadant. Mastern i 4K ska heta `<namn>-4k.mp4` och den med ljud `<namn>.mp4`. Finns `<namn>-skarp.mp4` används den i stället för 4K-filen.

Uppskalad film blir lite vaxig: läderytan och stygnen suddas ut. `skarp.py` hämtar tillbaka dem ur fotot som filmen gjordes av, på allt som inte rör sig. Gående ben (`steg`) går inte att göra så, eftersom skon rör sig.

## Byta en bild eller film efter lanseringen

Filerna i `slinga`, `film` och `3d` sparas i ett år hos besökaren. Lägg därför en ändrad film under ett nytt namn, annars ser gamla besökare den förra.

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
| regn (kvadrat), regn-bred, regn-bred-4k | a5194c0c, 1dc71086, eef255e1 |
| skovard, skovardhog | c36d2264, e3199ea7 |
| hyllan, studio, fotpass | f548d61a, 547c01a8, 3fe1add4 |
| kat-sneakers, kat-kangor, kat-ballerinor | 25ba2fdc, bf12321b, 941ce0c2 |
| verkstad, konto, borta | 1c12a2e1, b49df443, 105901f2 |
| paket, svep, kontor, dans, disk | 7ac3a9f1, cabc49f6, 60b31782, 84018ecf, 33a0c772 |
| horn (golvet bakom 3D-skorna) | dea111cf |
| Tomma platser till Studion: plats-kullersten, -sno, -tra, -trappa | 33b393d4, e2e328c3, f2ca6a07, 278f66d7 |
| snorning, packa, provrunda | 13f26add, 9771721c, d45e3582 |
| skovagg (alla sorter på en vägg) | 01bd3be0 |
| Filmer: vaggen-bred, vaggen-hog | 71ac7bf3, 7ace9e99 |
| Filmer: isar-bred, isar-hog | 51154203, ab0810d9 |
| Filmer: steg-kullersten, -sno, -tra | 04fd3ecf, e7048c30, 4331a028 |
| Filmer: steghog-kullersten, -sno, -tra | 3c52f28b, 690ff8cf, e138ac58 |
| Filmer: regn-bred, skovard | a25818d0, 33800551 |
| Filmer: skovardhog, paket | c33edb87, 47259b57 |
| Filmer: kat-sneakers, -kangor, -ballerinor | 22e5369a, ab6ee22e, 29f1f911 |
| Filmer: studio, verkstad, konto, borta, disk | c8ab5c3e, 9224c91a, 7e4382d2, d3e5a4c4, ecd2e2da |
| Samma i 4K: regn-bred, skovardhog, paket | 8108d4d9, 72ec7b83, 5456b983 |
| Samma i 4K: kat-sneakers, -kangor, -ballerinor | 605f6177, f7bf8f07, e694f765 |
| Samma i 4K: studio, verkstad, konto, borta, disk | 8affa11c, 74a9c774, 090a6b83, d15c0a06, 15e88ee5 |

Bilderna är skapade med AI. Det står på sidan Om oss. När riktiga skor finns i lager ska produktbilderna bytas mot foton av de skorna.

`kartong-fri.webp` är skokartongen ur `paket.webp`, frilagd med `kartong.py`. Den står på hyllan för skor som saknar foto.

`hyllan-fylld.webp` är inte skapad med AI-verktyget. Den är exempelhyllan, fotad från sidan Skohyllan utan namnen. Fota om den när skorna på hyllan ändras.

`snorvav.webp` är väven i det blå snöret, uträtad ur `skovard.webp` med `snorvav.py`. Den används när Snörningen ritar snöret över `snorning.webp`. Hålens lägen i fotot står i `apps/webb/src/snorning/rita.ts`; byts fotot måste de mätas om.

Måttbladen i `apps/webb/public/matt` görs med `mattblad.py`.
