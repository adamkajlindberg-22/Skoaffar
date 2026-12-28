"""Gör måttbladet som kunden skriver ut och ställer foten på.

    pip install fpdf2
    python mattblad.py

Skriver apps/webb/public/matt/mattblad-sv.pdf och -en.pdf. Bladet är A4 och skalan räknas från papperets nedre kant,
så att kanten kan ligga mot väggen. Kortrutan visar om skrivaren har ändrat storleken: ett bankkort är 85,6 × 54 mm (ISO/IEC 7810).
"""
import re
from pathlib import Path

from fpdf import FPDF
from fpdf.drawing import DeviceRGB, PaintedPath, Transform
from fpdf.svg import svg_path_converter

ROT = Path(__file__).resolve().parent.parent
UT = ROT / "apps/webb/public/matt"
TYP = ROT / "paket/design/typsnitt/app"
NATT, TYST, BLA, SVAG = (5, 15, 51), (74, 82, 112), (35, 66, 224), (190, 198, 222)
KORT = (54.0, 85.6)
LINJE = 22.0  # linjen foten ställs mot, från papperets vänstra kant
FRAN, TILL = 200, 285  # skalan för längden. Närmare kanten än så skriver många skrivare inte.
BRED = (70, 125)

TEXT = {
    "sv": {
        "titel": "Måttblad", "under": "Kardua. Börja nerifrån.",
        "steg": ["Skriv ut i verklig storlek, 100 procent.", "Lägg ett bankkort i rutan. Det ska fylla den precis.", "Lägg papperets nedre kant mot en vägg.", "Ställ hälen mot väggen och fotens vänstra sida mot den blå linjen.", "Läs av vid den längsta tån och där foten är bredast. Mät båda fötterna."],
        "kort": "Bankkort", "kant": "Den här kanten mot väggen", "langd": "Längd i millimeter", "bredd": "Bredd", "vanster": "Vänster", "hoger": "Höger", "l": "längd", "b": "bredd",
        "sist": "Skriv in måtten i Fotpasset.",
    },
    "en": {
        "titel": "Foot measure", "under": "Kardua. Start from the ground up.",
        "steg": ["Print at actual size, 100 percent.", "Lay a bank card in the box. It should fill it exactly.", "Lay the bottom edge of the paper against a wall.", "Put your heel to the wall and the left side of your foot to the blue line.", "Read at your longest toe and at the widest part. Measure both feet."],
        "kort": "Bank card", "kant": "This edge against the wall", "langd": "Length in millimetres", "bredd": "Width", "vanster": "Left", "hoger": "Right", "l": "length", "b": "width",
        "sist": "Enter your measurements in the Foot passport.",
    },
}


def banor(namn, var="ordmarke"):
    kod = (ROT / "paket/design/src/banor.ts").read_text()
    i = kod.index(var)
    ruta = [float(x) for x in re.search(r'viewBox: "([^"]+)"', kod[i:]).group(1).split()]
    return ruta, re.search(namn + r':\s*"([^"]+)"', kod[i:]).group(1)


def blad(sprak, text, snitt):
    p = FPDF("P", "mm", "A4")
    p.set_auto_page_break(False)
    p.set_margin(0)
    p.set_title(f"Kardua. {text['titel']}")
    p.set_lang(sprak)
    p.set_creator("Kardua")
    for namn, data in snitt.items():
        p.add_font("Mona", namn, str(data))
    p.add_page()
    y = lambda mm: 297 - mm  # millimeter från papperets nedre kant

    def skriv(x, yy, s, pt=9, stil="", farg=NATT, bredd=None, mitt=False, rad=1.34):
        p.set_font("Mona", stil, pt)
        p.set_text_color(*farg)
        p.set_xy(x, yy)
        if bredd:
            p.multi_cell(bredd, pt * .3528 * rad, s, align="C" if mitt else "L", new_x="LEFT", new_y="NEXT")
        else:
            p.cell(text=s)
        return p.get_y()

    # Foten i svag ton visar hur man ska stå. Samma form som i Fotpasset, 267 mm lång.
    _, fot = banor("fot", "ovanifran")
    with p.drawing_context() as c:
        b = PaintedPath()
        svg_path_converter(b, fot)
        b.style.fill_color = DeviceRGB(*[v / 255 for v in (238, 241, 250)])
        b.style.stroke_color = None
        b.transform = Transform.rotation_d(-90).translate(LINJE + 44.2, y(0))
        c.add_item(b)

    # Längden: en rad för varje millimeter.
    slut = LINJE + 108
    for mm in range(FRAN, TILL + 1):
        tio, fem = mm % 10 == 0, mm % 5 == 0
        p.set_draw_color(*(NATT if tio else TYST if fem else SVAG))
        p.set_line_width(.28 if tio else .2 if fem else .12)
        p.line(LINJE, y(mm), slut if fem else slut - 4, y(mm))
        if tio:
            skriv(slut + 1.6, y(mm) - 2.1, str(mm), 10, "B")
    skriv(LINJE, y(TILL) - 7.2, text["langd"], 8.5, "B")

    # Bredden: måttet från linjen, där foten brukar vara som bredast.
    under, over = 160, 194
    for mm in range(BRED[0], BRED[1] + 1):
        tio, fem = mm % 10 == 0, mm % 5 == 0
        p.set_draw_color(*(NATT if tio else TYST if fem else SVAG))
        p.set_line_width(.28 if tio else .2 if fem else .12)
        p.line(LINJE + mm, y(under), LINJE + mm, y(over if tio else over - 3 if fem else over - 5))
        if tio:
            skriv(LINJE + mm - 6, y(under) + 1, str(mm), 9, "B", bredd=12, mitt=True)
    skriv(LINJE + 50, y(over) + 15, text["bredd"], 8.5, "B")

    # Linjen foten ställs mot.
    p.set_draw_color(*BLA)
    p.set_line_width(.9)
    p.line(LINJE, y(12), LINJE, y(TILL))

    # Kortet står på papperets kant, så att både storleken och läget på papperet kontrolleras.
    kx = 210 - 14 - KORT[0]
    p.set_draw_color(*NATT)
    p.set_line_width(.35)
    p.line(kx, y(6), kx, y(KORT[1]))
    p.line(kx + KORT[0], y(6), kx + KORT[0], y(KORT[1]))
    p.line(kx, y(KORT[1]), kx + KORT[0], y(KORT[1]))
    skriv(kx, y(50), text["kort"], 11, "B", bredd=KORT[0], mitt=True)
    skriv(kx, y(44), "85,6 × 54 mm" if sprak == "sv" else "85.6 × 54 mm", 9, "", TYST, bredd=KORT[0], mitt=True)

    skriv(LINJE + 14, y(15), text["kant"], 9, "B")

    # Text till höger om foten.
    tx, tb = 152, 46
    ruta, bok = banor("bokstaver")
    _, sno = banor("snore")
    s = 34 / ruta[2]
    for d, farg in ((bok, NATT), (sno, BLA)):
        with p.drawing_context() as c:
            b = PaintedPath()
            svg_path_converter(b, d)
            b.style.fill_color = DeviceRGB(*[v / 255 for v in farg])
            b.style.stroke_color = None
            b.transform = Transform.translation(-ruta[0], -ruta[1]).scale(s).translate(tx, 11)
            c.add_item(b)
    yy = skriv(tx, 24, text["titel"], 15, "B", bredd=tb)
    yy += 3
    for i, r in enumerate(text["steg"], 1):
        skriv(tx, yy, str(i), 10, "B", BLA)
        yy = skriv(tx + 6, yy, r, 8.8, "", bredd=tb - 6) + 1.8
    yy += 5
    for fot in ("vanster", "hoger"):
        skriv(tx, yy, text[fot], 9.5, "B")
        for j, m in enumerate(("l", "b")):
            x0 = tx + j * 24
            p.set_draw_color(*TYST)
            p.set_line_width(.2)
            p.line(x0, yy + 13, x0 + 20, yy + 13)
            skriv(x0, yy + 13.6, f"{text[m]}, mm", 7.5, "", TYST)
        yy += 22
    skriv(tx, yy, text["sist"], 8.8, "B", bredd=tb)
    UT.mkdir(parents=True, exist_ok=True)
    fil = UT / f"mattblad-{sprak}.pdf"
    p.output(str(fil))
    print(fil.name, fil.stat().st_size // 1024, "kB")


if __name__ == "__main__":
    snitt = {"": TYP / "Kardua-Brod.ttf", "B": TYP / "Kardua-Stark.ttf"}
    for sprak, text in TEXT.items():
        blad(sprak, text, snitt)
