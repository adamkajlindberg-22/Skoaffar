"""Ritar loggan, appikonens k och flikens k.

    pip install shapely
    python logga.py
    npm run ikoner -w apps/webb
    (cd apps/app && npm run ikoner)

Snöret ritas längs ett enda mittstreck. Det går över stapeln upptill och bakom den nedtill, och bokstaven viker undan lika
mycket överallt. Samma mellanrum skiljer k:et från a:et. Små ikoner får en grövre teckning med större mellanrum, annars blir
de grötiga. Bokstäverna a, r, d, u och a kommer ur Mona Sans och ligger i paket/design/logga/marken.json.

Skriver ordmarke i paket/design/src/banor.ts, marken.json och de färdiga loggfilerna i paket/design/logga.
"""
import json
import re
from pathlib import Path

from shapely.affinity import translate
from shapely.geometry import LineString, box

ROT = Path(__file__).resolve().parent.parent
LOGGA = ROT / "paket/design/logga"
BANOR = ROT / "paket/design/src/banor.ts"
KALK, PATIO, NATT, SKEN = "#F6F7F5", "#2342E0", "#050F33", "#A9C4FF"

# Stapelns kanter, x-höjden och foten ur typsnittet. y räknas nedåt.
ORD = dict(stapel=(62.0, 122.6), topp=0, x_hojd=100.0, fot=364.5, over=176, under=294, bredd=56, lucka=13, spets=330, mjuk=100, utanfor=24)
IKON = ORD | dict(stapel=(66, 134), over=174, under=298, bredd=64, lucka=16, spets=342, mjuk=104, utanfor=44)
FLIK = ORD | dict(stapel=(70, 144), x_hojd=84, over=160, under=284, bredd=72, lucka=27, spets=366, utanfor=60)
# Sexton punkter: 30 enheter är en punkt, och kanterna ligger på hela punkter.
FLIK16 = dict(stapel=(180, 240), topp=60, x_hojd=150, fot=420, over=210, under=332, bredd=62, lucka=29, spets=424, mjuk=92, utanfor=50)


def kurva(a, b, c, d, n=120):
    punkt = lambda t: tuple((1 - t) ** 3 * p + 3 * (1 - t) ** 2 * t * q + 3 * (1 - t) * t * t * r + t ** 3 * s for p, q, r, s in zip(a, b, c, d))
    return [punkt(i / n) for i in range(n + 1)]


def mittstreck(m, slut):
    """Armen in, öglan runt stapeln och benet ut. Ger kurvorna och hur långt fram snöret ligger ovanpå."""
    y1, y2, xh, fot = m["over"], m["under"], m["x_hojd"], m["fot"]
    ut, steg = m["utanfor"], 2.58 * m["utanfor"]
    vanster = m["stapel"][0] - m["lucka"] - m["bredd"] / 2
    mitt, r = (y1 + y2) / 2, (y2 - y1) / 2
    cx, k = vanster + r, 0.5523 * r
    return [
        ((slut + steg, xh - ut), (slut - 52, xh + 38), (cx + m["mjuk"], y1), (cx, y1)),
        ((cx, y1), (cx - k, y1), (vanster, mitt - k), (vanster, mitt)),
        ((vanster, mitt), (vanster, mitt + k), (cx - k, y2), (cx, y2)),
        ((cx, y2), (cx + m["mjuk"], y2), (slut - 52, fot - 38), (slut + steg, fot + ut)),
    ]


def punkter(kurvor):
    return [p for i, k in enumerate(kurvor) for p in kurva(*k)[1 if i else 0:]]


def tjock(linje, bredd):
    return LineString(linje).buffer(bredd / 2, cap_style="flat", join_style="round", quad_segs=90)


def rita(m):
    """Ger stapeln, snöret och mittstreckets kurvor."""
    s0, s1 = m["stapel"]
    ram, mitt = box(-900, m["x_hojd"], 3000, m["fot"]), (m["over"] + m["under"]) / 2
    a, b = m["spets"] - 120, m["spets"] + 40
    for _ in range(40):  # flyttar armen tills spetsen slutar där den ska
        slut = (a + b) / 2
        lang = tjock(punkter(mittstreck(m, slut)), m["bredd"]).intersection(ram).bounds[2]
        a, b = (a, slut) if lang > m["spets"] else (slut, b)
    kurvor = mittstreck(m, slut)
    stapel = box(s0, m["topp"], s1, m["fot"]).difference(tjock(punkter(kurvor[:2]), m["bredd"] + 2 * m["lucka"]))
    snore = tjock(punkter(kurvor), m["bredd"]).difference(box(s0 - m["lucka"], mitt, s1 + m["lucka"], 3000)).intersection(ram)
    return stapel, snore, kurvor


def bana(form, flytt=0.0):
    ut = []
    for p in getattr(form, "geoms", [form]):
        if p.area < 8:
            continue
        horn = list(translate(p, flytt).exterior.simplify(0.04).coords)[:-1]
        ut.append("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in horn) + "Z")
    return "".join(ut)


def kommandon(vag):
    return [(c, [float(t) for t in re.findall(r"-?\d+(?:\.\d+)?", tal)]) for c, tal in re.findall(r"([MLHVQCZ])([^MLHVQCZ]*)", vag)]


def flytta(vag, dx):
    """Flyttar en färdig bana i sidled."""
    ut = []
    for c, tal in kommandon(vag):
        nya = tal if c == "V" else [t + dx if c == "H" or i % 2 == 0 else t for i, t in enumerate(tal)]
        ut.append(c + " ".join(f"{t:.1f}" for t in nya))
    return "".join(ut)


def kanter(vag):
    """Vänster, höger och nederkanten."""
    x = [t for c, tal in kommandon(vag) if c in "MLHQC" for i, t in enumerate(tal) if c == "H" or i % 2 == 0]
    y = [t for c, tal in kommandon(vag) if c in "MLVQC" for i, t in enumerate(tal) if c == "V" or i % 2]
    return min(x), max(x), max(y)


def marke(m):
    stapel, snore, _ = rita(m)
    x0, y0, x1, y1 = stapel.union(snore).bounds
    return {"ruta": [round(v, 1) for v in (x0, y0, x1 - x0, y1 - y0)], "stapel": bana(stapel), "snore": bana(snore)}


def svg(ruta, *delar, botten=None):
    x, y, b, h = ruta
    golv = f'<rect x="{x}" y="{y}" width="{b}" height="{h}" fill="{botten}"/>' if botten else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x:g} {y:g} {b:g} {h:g}" role="img" aria-label="Kardua">{golv}' + "".join(f'<path d="{d}" fill="{f}"/>' for d, f in delar) + "</svg>\n"


def main():
    marken = json.loads((LOGGA / "marken.json").read_text())
    stapel, snore, kurvor = rita(ORD)
    dx = -snore.bounds[0]  # öglan börjar på noll
    a0 = kanter(marken["ardua"])[0]
    ardua = flytta(marken["ardua"], ORD["spets"] + ORD["lucka"] - a0 + dx)
    _, hoger, ner = kanter(ardua)
    bokstaver, trad = bana(stapel, dx) + ardua, bana(snore, dx)
    ruta = (0, 0, round(hoger, 1), round(ner + 0.5, 1))
    par = lambda p: f"{p[0] + dx:.0f} {p[1]:.0f}"
    nal = f"M{par(kurvor[0][0])}" + "".join(f" C{par(k[1])} {par(k[2])} {par(k[3])}" for k in kurvor)
    rad = f'export const ordmarke = {{ viewBox: "0 0 {ruta[2]:g} {ruta[3]:g}", bokstaver: "{bokstaver}", snore: "{trad}", nal: "{nal}" }} as const;'
    kod = BANOR.read_text()
    kod = re.sub(r"export const ordmarke = .*", lambda _: rad, kod)
    BANOR.write_text(kod)

    marken |= {"ikon": marke(IKON), "flik": marke(FLIK), "flik16": {**marke(FLIK16), "ruta": [0, 0, 480, 480]}}
    (LOGGA / "marken.json").write_text(json.dumps(marken, indent=1) + "\n")
    for namn, bok, tr in (("kardua", NATT, PATIO), ("kardua-pa-morkt", KALK, SKEN), ("kardua-svart", "#000000", "#000000"), ("kardua-vit", "#FFFFFF", "#FFFFFF")):
        (LOGGA / f"{namn}.svg").write_text(svg(ruta, (bokstaver, bok), (trad, tr)))
    i = marken["ikon"]
    for namn, bok, tr in (("k", NATT, PATIO), ("k-pa-morkt", KALK, SKEN), ("k-svart", "#000000", "#000000"), ("k-vit", "#FFFFFF", "#FFFFFF")):
        (LOGGA / f"{namn}.svg").write_text(svg(i["ruta"], (i["stapel"], bok), (i["snore"], tr)))
    print("Loggan är ritad.", "Ordmärket är", ruta[2], "×", ruta[3], "| a börjar på", round(a0, 1))


if __name__ == "__main__":
    main()
