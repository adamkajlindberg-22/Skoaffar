# Kardua 3D

Här byggs 3D-modellerna i `apps/webb/public/3d`. Allt räknas fram med Python och Blender (som Python-paketet `bpy`), utan inköpta eller nedladdade modeller.

Tre former återanvänds i åtta färger:

| Form | Skor | Nätets storlek |
|---|---|---|
| Sneaker | omvag, kvarter, sent, kaj | cirka 173 000 trianglar, 1,3 MB |
| Känga | backe, trapp | cirka 214 000 trianglar, 1,5 MB |
| Ballerina | torg, vals | cirka 154 000 trianglar, 1,0 MB |

Foten finns i tre filer, en per form, eftersom innersulan ligger olika högt: `fot.glb` (sneaker), `fot-kanga.glb` och `fot-ballerina.glb`.

## Bygga om

Kräver Python 3.13 och Node 22.

```bash
cd 3d
python3.13 -m venv ~/kardua-3d-venv        # utanför repot
~/kardua-3d-venv/bin/pip install bpy==5.3.1 numpy scipy scikit-image opencv-python-headless pillow
npm install --ignore-scripts

~/kardua-3d-venv/bin/python glb.py omvag kvarter sent kaj   # sneakers
~/kardua-3d-venv/bin/python glb.py backe trapp              # kängor
~/kardua-3d-venv/bin/python glb.py torg vals                # ballerinor
~/kardua-3d-venv/bin/python glb.py fot                      # de tre fotfilerna
```

En form tar ungefär en minut, och varje extra färg några sekunder. Filerna skrivs över i `apps/webb/public/3d`.

- **Ändra en färg:** tabellen `SKOR` överst i `sko.py`. Färgerna är ytans egen färg, så skon blir ljusare i starkt ljus.
- **Lägga till en färg:** en ny rad i `SKOR`, och sedan `glb.py <handle>`.
- **Ändra formen:** tabellerna `LAGSKO`, `KANGA` och `BALLERINA` i `form.py`. Om skon blir längre bakåt säger `glb.py` till att `noll` i `sko.matt` ska uppdateras. Kör då också om `glb.py fot`.

## Axlar och mått

- Enhet: meter, verklig storlek (sneakern är 0,28 m lång).
- **+X** pekar mot tån, **+Y** uppåt, **+Z** mot skons utsida. Det är en högersko; vänstern får man genom att spegla Z.
- Origo ligger på marken vid hälens bakkant: hälen i x = 0, marken i y = 0, mitten av skon ungefär i z = 0.
- Fotfilerna har samma origo. Lägg foten på samma plats som skon, så sitter den rätt.

## Noder

Skorna: `ovandel`, `foder`, `plos`, `snoren`, `hal` (öljetterna), `innersula`, `yttersula`. Ballerinorna saknar `plos`, `snoren` och `hal`; deras rosett och kantband hör till `ovandel`. Kängans hank och råkant hör också till `ovandel`. En nod kan ha flera material, till exempel läder och stygn.

Foten: `hud` (huden) och ett ben per nod: `skenben`, `vadben`, `sprangben`, `halben`, `batben`, `tarningsben`, `kilben1`–`3`, `mellanfotsben1`–`5`, `sesamben` och `tafalang1a`–`5c` (1 är stortån, a är närmast foten).

## Visa på webben

Filerna är packade med `EXT_meshopt_compression`, så laddaren behöver `setMeshoptDecoder`. Texturerna är WebP. Skuggorna i veck och sömmar är inbakade som hörnfärg.

I en isärtagen vy ska `foder` flyttas exakt lika långt som `ovandel`. Annars skär fodret igenom lädret.

Tonmappningen `NeutralToneMapping` håller färgerna rätt. `ACESFilmic` och `AgX` bleker dem.

## Filerna

| Fil | Gör |
|---|---|
| `form.py` | Lästens och ovandelens grundform, ren matematik |
| `sko.py` | Alla delar: paneler, sömmar, sulor, snören, öljetter, rosett |
| `fot.py` | Ben och hud, anpassade så att de ryms i skon |
| `glb.py` | Bygger, gallrar, bakar skuggor och skriver GLB |
| `packa.mjs` | Material, texturer och komprimering |
| `textur.py` | Gör texturerna i `texturer/` (behöver bara köras om de ska ändras) |

Källor och licenser står i `KALLOR.md`.
