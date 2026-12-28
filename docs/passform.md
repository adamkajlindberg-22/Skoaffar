# Så räknas passformen

All räkning ligger i `paket/passform` och används av både sajten och appen.

1. **Längsta foten gäller.** Kunden mäter båda fötterna. Skon ska rymma den längsta.
2. **Luft framför tån** = skons innerlängd minus fotens längd, i millimeter.
3. **Domen** beror på skotypen:

| Skotyp | Sitter när luften är |
|---|---|
| Sneaker | 10–15 mm |
| Känga | 12–18 mm |
| Löpsko | 12–18 mm |
| Loafer | 5–10 mm |
| Ballerina | 4–9 mm |
| Pump | 2–6 mm |

Upp till 5 mm utanför blir det "tajt" eller "rymlig". Längre bort blir det "klämmer" eller "glappar".

4. **Skiljer fötterna mer än 5 mm** föreslås en innersula i den kortare fotens sko.
5. **Mätfelet syns alltid:** ±2 mm med linjal, ±4 mm från en uppmätt innersula och ±5 mm räknat från storleken i en annan sko. Kan mätfelet ändra domen visas två storlekar.
6. **Saknas innermåttet** räknas längden från storleken (EU-storlek × 20/3) och märks "uträknat". I listan står "Innermått saknas", och skon räknas inte till dem som sitter.
7. **Bredden** bedöms bara när både foten och skon är uppmätta.

## Storlekar i andra länder

`iAndraLander` räknar från EU-storleken: UK är lästens längd i tum gånger tre minus 25, avrundat till närmaste halva. US herr är en storlek över UK, US dam två och en halv. Märkena skiljer sig åt, så sidan skriver alltid "ungefär". Centimeterstorleken (Japan) är fotens längd, avrundad till närmaste halva centimeter.

## Måttbladet

`apps/webb/public/matt/mattblad-sv.pdf` och `-en.pdf` är ett A4 med färdig skala i millimeter. De görs med `bildverkstad/mattblad.py`. Skalan stämmer bara i utskrift på 100 procent, så bladet har en ruta där ett bankkort ska få plats precis.

## Skon på golvet

Skon skalas så att innersulan i 3D-modellen blir lika lång som skons innermått i den valda storleken. Hela skons längd följer av modellen och är alltså uträknad, inte uppmätt. Det står på sidan.

## Snöret

Sajten föreslår en annan snörning bara när den hjälper: om hälen glider i en sko som är rymlig, eller om det tar emot på bredden. En sko som klämmer eller glappar har fel storlek, och då säger vi ingenting om snören.

## När kunderna har svarat

Tio dagar efter leverans frågar Skohyllan hur skon satt. Svaren räknas ihop i vyn `public.passvar` i Supabase. När en modell har minst 20 svar kan gränserna flyttas, högst 5 mm. Funktionen `granser()` räknar ut de nya, och de skrivs i fältet `granser` på skon i Shopify.
