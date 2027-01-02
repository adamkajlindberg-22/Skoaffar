"""Gör appens smala snitt ur sajtens typsnittsfil. Kräver fonttools och brotli.

    python paket/design/typsnitt/snitt.py

Namnen på skoväggen står tätt på en liten telefon. Sajten ställer bredden i CSS, men appen behöver en egen fil.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HAR = Path(__file__).parent
NAMN, BREDD, VIKT = "Hylla", 92, 590

ny = instancer.instantiateVariableFont(TTFont(HAR / "Kardua.woff2"), {"wdth": BREDD, "wght": VIKT})
ny.flavor = None
for id_, text in {1: f"Kardua {NAMN}", 2: "Regular", 3: f"Kardua-{NAMN} 1.0", 4: f"Kardua {NAMN}", 6: f"Kardua-{NAMN}"}.items():
    ny["name"].setName(text, id_, 3, 1, 0x409)
for id_ in (16, 17, 21, 22, 25):
    ny["name"].removeNames(nameID=id_)
# Varje snitt är en egen familj, så telefonen ska inte försöka göra det fetare.
ny["OS/2"].usWeightClass, ny["OS/2"].fsSelection, ny["head"].macStyle = 400, 192, 0
ny.save(HAR / "app" / f"Kardua-{NAMN}.ttf")
