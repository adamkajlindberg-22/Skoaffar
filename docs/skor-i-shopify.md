# Så läggs en sko in i Shopify

Kardua läser produktens namn, beskrivning, pris, bilder och storlekar, plus fälten nedan. Alla fält ligger i namnrymden `kardua` och måste vara läsbara för Storefront API. Saknas ett fält säger sidan att uppgiften saknas. Den gissar aldrig.

Varje variant ska ha ett alternativ som heter **Storlek** med EU-storleken, till exempel `42` eller `42,5`.

| Fält | Krävs | Exempel |
|---|---|---|
| `skotyp` | Ja, annars visas inte skon | `sneaker`, `kanga`, `ballerina`, `loafer`, `pump`, `lopsko` |
| `innermatt` | För att kunna säga om den sitter | `{"42":{"langd":280,"bredd":101,"kalla":"leverantor"}}` i millimeter. `kalla` är `leverantor`, `uppmatt` (ni har mätt själva) eller `tabell`. |
| `material_ovandel`, `material_foder`, `material_yttersula` | Ja, enligt lag | `lader`, `mocka`, `textil`, `gummi`, `vaxad_bomull`, `annat` |
| `tillverkare`, `ansvarig_eu` | Ja, enligt lag | `{"namn":"…","adress":"…","epost":"…"}` |
| `leveransdagar` | För leveransdag och filter | `[5,9]` |
| `lagsta_pris_30` | När priset är sänkt | `999` |
| `last` | | `smal`, `normal`, `bred` |
| `farg` | | `konjak`, `vit`, `svart`, `brun`, `vinrod`, `marin` |
| `klackhojd` | | `25`, i millimeter |
| `underlag`, `vader` | | `gata`, `kullersten`, `gras`, `sno`, `inne` och `torrt`, `regn`, `slask`, `minusgrader`, `varme`. Skrivs `["gata","gras"]`. |
| `material_snoren`, `skovard` | | `textil` och `["kram"]`, där texten är vårdvarans handle i Shopify |
| `modell_dag`, `modell_rontgen` | För lampan | Adressen till två bilder tagna från samma plats |
| `granser` | När minst 20 kunder har svarat på "Hur satt den?" | `[11,16]`, se [passform.md](passform.md) |

En vårdvara är en vanlig produkt i en samling med handtaget `skovard`. Den har fältet `for_material`, till exempel `["lader"]`.

Bild 1 är skon ensam från sidan. Bild 2 är paret.
