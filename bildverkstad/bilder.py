"""Gör om fotomastrar till webbens bilder.

    python bilder.py <mapp med mastrar> [namn ...]

Mastrarna (4K till 5K, PNG) ligger inte i git. Vilka de är och hur de gjordes står i LÄSMIG.md.
Skriver till apps/webb/public/bilder. Next.js gör sedan AVIF och WebP i rätt storlek för varje skärm.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

UT = Path(__file__).resolve().parent.parent / "apps/webb/public/bilder"
HEL = 5120  # miljöer som fyller skärmen, så att även en 5K-skärm får full skärpa. Skrollfilmernas bilder är mindre, för grafikkortet
PATIO = np.array([0x23, 0x42, 0xE0], np.float32)


def las(p):
    b = cv2.imread(str(p), cv2.IMREAD_COLOR)
    if b is None:
        raise SystemExit(f"Hittar inte {p}")
    return cv2.cvtColor(b, cv2.COLOR_BGR2RGB)


def skriv(namn, b, kvalitet=88):
    UT.mkdir(parents=True, exist_ok=True)
    p = UT / f"{namn}.webp"
    cv2.imwrite(str(p), cv2.cvtColor(b, cv2.COLOR_RGBA2BGRA if b.shape[2] == 4 else cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, kvalitet])
    return f"{p.name} {b.shape[1]}x{b.shape[0]} {p.stat().st_size // 1024} kB"


def skala(b, bredd):
    h = round(b.shape[0] * bredd / b.shape[1])
    return b if b.shape[1] <= bredd else cv2.resize(b, (bredd, h), interpolation=cv2.INTER_AREA)


def beskar(b, kvot, y=0.5, x=0.5):
    """Beskär till bredd/höjd = kvot. x och y säger vilken del som behålls."""
    h, w = b.shape[:2]
    if w / h > kvot:
        n = round(h * kvot); x0 = round((w - n) * x)
        return b[:, x0:x0 + n]
    n = round(w / kvot); y0 = round((h - n) * y)
    return b[y0:y0 + n]


def patioblatt(b, styrka=0.55):
    """Drar den målade sockeln och snörena mot varumärkets blå utan att röra läder, vägg och skuggor."""
    f = b.astype(np.float32)
    hsv = cv2.cvtColor(b, cv2.COLOR_RGB2HSV).astype(np.float32)
    mask = np.clip((hsv[..., 1] - 95) / 70, 0, 1) * np.clip(1 - np.abs(hsv[..., 0] - 115) / 14, 0, 1)
    mask = cv2.GaussianBlur(mask, (0, 0), 2)[..., None] * styrka
    ljus = f.max(axis=2, keepdims=True) / PATIO.max()
    mal = PATIO * ljus * 1.06
    return np.clip(f * (1 - mask) + mal * mask, 0, 255).astype(np.uint8)


def natt(b, svart=(5, 15, 51), mitt=(120, 158, 222), vit=(244, 249, 255), styrka=0.8, brytpunkt=0.5, lag=None):
    """Tonar röntgenbilder så att mörkret blir exakt Natt och benen blir Sken till vitt."""
    g = cv2.cvtColor(b, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    lag = np.percentile(g, 6) if lag is None else lag
    g = np.clip((g - lag) / (0.985 - lag), 0, 1)
    x = [0, brytpunkt, 1]
    ton = np.stack([np.interp(g, x, [svart[i], mitt[i], vit[i]]) for i in range(3)], -1)
    f = b.astype(np.float32)
    return np.clip(f * (1 - styrka) + ton * styrka, 0, 255).astype(np.uint8)


def forlang(b, kvot=0.5):
    """Förlänger sockeln nedåt till 1:2 genom att spegla dess släta framsida."""
    h, w = b.shape[:2]
    n = round(w / kvot) - h
    return b if n <= 0 else np.concatenate([b, b[h - n:][::-1]])


def lager(b, px_per_mm, hal_px, mitt_px, hal_mm, bredd=2800):
    """Lägger en röntgen ovanifrån på en måttsatt yta, 350 x 140 mm. Mörkret blir genomskinligt."""
    g = cv2.cvtColor(b, cv2.COLOR_RGB2GRAY).astype(np.float32)
    k = bredd / 350 / px_per_mm
    M = np.float32([[k, 0, hal_mm * bredd / 350 - hal_px * k], [0, k, 70 * bredd / 350 - mitt_px * k]])
    bak = float(np.median(g[:200, :200]))
    g = cv2.GaussianBlur(g, (0, 0), 0.5 / k) if k < 1 else g
    g = cv2.warpAffine(g, M, (bredd, bredd * 140 // 350), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC, borderValue=bak)
    v = np.clip((g - bak - 3) / (236 - bak), 0, 1)
    farg = np.stack([np.interp(v, [0, .55, 1], [f, m, l]) for f, m, l in ((104, 178, 250), (146, 205, 252), (236, 255, 255))], -1)
    return np.concatenate([farg, (np.clip(v * 1.45, 0, 1) ** .82 * 255)[..., None]], -1).astype(np.uint8)


RECEPT = {}


def recept(f):
    RECEPT[f.__name__.replace("_", "-")] = f
    return f


@recept
def hero(m):
    yield "hero-dag", skala(patioblatt(las(m / "hero-a.png")), 3840), 90
    yield "hero-rontgen", skala(natt(las(m / "rontgen-b.png")), 3840), 90
    yield "hero-dag-mobil", skala(forlang(patioblatt(las(m / "hog-a.png"))), 2048), 90
    yield "hero-rontgen-mobil", skala(forlang(natt(las(m / "hog-r-b.png"))), 2048), 90


@recept
def isar(m):
    for bred, hog, namn in (("isar-hel", "isarhog-hel", "isar-hel"), ("isar-b", "isarhog-a", "isar")):
        yield namn, skala(patioblatt(las(m / f"{bred}.png")), 3840), 90
        yield f"{namn}-mobil", skala(patioblatt(las(m / f"{hog}.png")), 2160), 90


@recept
def underlag(m):
    for g in ("kullersten", "sno", "tra"):
        yield f"underlag-{g}", skala(las(m / f"steg-{g}.png"), HEL), 88
        yield f"underlag-{g}-mobil", skala(las(m / f"steghog-{g}.png"), 2160), 88


@recept
def ovan(m):
    # Uppmätt i bilden: innermåttet 925 till 5240 är 280 mm, foten 1022 till 4956 är 267 mm.
    yield "ovan-sko", lager(las(m / "ovan-sko.png"), 4315 / 280, 925, 1344, 20), 90
    yield "ovan-fot", lager(las(m / "ovan-fot.png"), 3934 / 267, 1022, 1344, 23), 90


@recept
def miljo(m):
    yield "regn", las(m / "regn-fardig.png"), 89
    for n in ("skovard", "hyllan", "studio", "fotpass", "kat-sneakers", "kat-kangor", "kat-ballerinor", "verkstad", "konto", "borta", "paket", "svep", "kontor", "dans", "disk", "horn", "provrunda"):
        yield n, skala(las(m / f"{n}.png"), HEL), 88
    yield "skovard-mobil", skala(las(m / "skovardhog.png"), 2160), 88


SNEAKERS = {"omvag": None, "kvarter": "vit", "sent": "svart", "kaj": "marin"}


@recept
def sneakers(m):
    import konturer as K
    import skofarg
    yield "omvag-rontgen", skala(natt(las(m / "rontgen-b.png")), 3840)[:, 1320:3480], 90
    for fil, kontur, (x0, x1), namn, bredd in (("isar-hel", K.SNEAKER_VAGG, (1205, 4265), "{}", 3060), ("hero-a", K.SNEAKER_HERO, (1320, 3480), "{}-dag", 2160), ("kat-sneakers", K.SNEAKER_TRAPPA, (0, None), "{}-par", 3840)):
        bild = las(m / f"{fil}.png")
        bild = bild if fil != "kat-sneakers" else skala(bild, HEL)
        mask = K.lader(bild, kontur, K.konjak, snoren=True)
        for h, farg in SNEAKERS.items():
            yield namn.format(h), skala(patioblatt(skofarg.farga(bild, mask, farg) if farg else bild)[:, x0:x1], bredd), 88


def _kangans_lader(b):
    import konturer as K
    return K.lader(b, K.KANGOR, K.brunt, luft=K.KANGOR_LUFT, tamp=K.KANGOR_SNORE)


def _ballerinans_lader(b):
    import konturer as K
    return K.lader(b, K.BALLERINA, K.vinrott, hal=K.BALLERINA_HAL)


# Kängan är mörk och våt. Himlen i glansen dras ner, annars syns den som grå fläckar i det ljusare lädret.
KONJAK = ("konjak", (66, 38, 27), .8)


@recept
def kangor(m):
    import skofarg
    b = skala(las(m / "kat-kangor.png"), HEL)
    for h, x in (("backe", b), ("trapp", skofarg.farga(b, _kangans_lader(b), *KONJAK))):
        yield h, skala(beskar(x[int(x.shape[0] * .1):], 1, .5, .855), 2400), 88
        yield f"{h}-par", skala(x, 3840), 88


@recept
def ballerinor(m):
    import skofarg
    b = skala(las(m / "kat-ballerinor.png"), HEL)
    for h, x in (("torg", b), ("vals", skofarg.farga(b, _ballerinans_lader(b), "svart"))):
        yield h, skala(beskar(x[int(x.shape[0] * .27):], 1, .5, .79), 2100), 88
        yield f"{h}-par", skala(x, 3840), 88


# Närbilderna till produktsidan: tre rutor ur originalet, utan omräkning, så att lädret är så skarpt som fotot är. Mitten i andelar och sidan i pixlar.
NARA = {
    "sneakers": [(.638, .50, 960), (.499, .402, 960), (.375, .484, 960)],
    "kangor": [(.60, .69, 1000), (.761, .441, 1000), (.695, .719, 900)],
    "ballerinor": [(.654, .654, 760), (.592, .647, 760), (.765, .605, 800)],
}


def _narbilder(namn, sort, bild):
    H, W = bild.shape[:2]
    for i, (cx, cy, s) in enumerate(NARA[sort], 1):
        x, y = int(cx * W - s / 2), int(cy * H - s / 2)
        yield f"{namn}-nara-{i}", bild[y:y + s, x:x + s], 88


@recept
def nara(m):
    import konturer as K
    import skofarg
    b = las(m / "isar-hel.png")
    lader = K.lader(b, K.SNEAKER_VAGG, K.konjak, snoren=True)
    for h, farg in SNEAKERS.items():
        yield from _narbilder(h, "sneakers", patioblatt(skofarg.farga(b, lader, farg) if farg else b))
    for sort, fil, forst, sen, mask, farg in (("kangor", "kat-kangor", "backe", "trapp", _kangans_lader, KONJAK), ("ballerinor", "kat-ballerinor", "torg", "vals", _ballerinans_lader, ("svart",))):
        b = las(m / f"{fil}.png")
        yield from _narbilder(forst, sort, b)
        yield from _narbilder(sen, sort, skofarg.farga(b, mask(b), *farg))


def _morkt_lader(b):
    h = cv2.cvtColor(cv2.GaussianBlur(b, (0, 0), 1.5), cv2.COLOR_RGB2HSV)
    return ((h[..., 0] < 12) | (h[..., 0] > 172)) & (h[..., 1] > 75) & (h[..., 2] > 30)


def _ljusa(b, styrka, farg=(1, 1, 1)):
    """Skogens och kvällens ljus blir hyllans dagsljus."""
    f = (b.astype(np.float32) / 255) ** 2.2 * np.array(farg, np.float32) * styrka
    return (np.clip(f / (1 + f * .25), 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)


@recept
def fria(m):
    """Skorna på genomskinlig botten, till Skohyllan. Kör om `hyllan-fylld.webp` efteråt, den är fotad från sidan."""
    import frilagg
    import konturer as K
    import skofarg
    b = las(m / "isar-hel.png")
    kant, lader = K.hel_sneaker(b), K.lader(b, K.SNEAKER_VAGG, K.konjak, snoren=True)
    for h, farg in SNEAKERS.items():
        yield f"{h}-fri", frilagg.fristall(patioblatt(skofarg.farga(b, lader, farg) if farg else b), kant, 1600), 90
    b = skala(las(m / "kat-kangor.png"), 3840)
    kant = frilagg.kontur(b, frilagg.KANGOR, plocka=_morkt_lader, utanfor=.01)
    for h, x, ljus in (("backe", b, 1.9), ("trapp", skofarg.farga(b, _kangans_lader(b), *KONJAK), 1.25)):
        yield f"{h}-fri", frilagg.fristall(_ljusa(x, ljus, (1.02, .97, 1.02)), kant, 1200, luft=.025), 90
    b = skala(las(m / "kat-ballerinor.png"), HEL)
    kant = K.hel_ballerina(b)
    for h, x in (("torg", b), ("vals", skofarg.farga(b, _ballerinans_lader(b), "svart"))):
        yield f"{h}-fri", frilagg.fristall(_ljusa(x, 1.05, (.94, 1, 1.12)), kant, 1300, luft=.04), 90


@recept
def vaggen(m):
    """Skoväggen: hela fotot, ett kort per sko, och de elva skorna friställda. Kör `skovagg.py` och `hylla_kort.py` först."""
    import frilagg
    import skovagg as V
    varm = lambda b: np.clip(b * V.VARMT, 0, 255).astype(np.uint8)
    hel = varm(las(m / "skovagg-ren.png"))
    yield "skovagg", skala(beskar(hel, 16 / 9), HEL), 86
    for namn, form in V.FORMER.items():
        kort = las(m / f"{namn}-stor.png")
        if namn != "ballerina":
            yield namn, varm(kort), 86
        mask = V.sko_mask(cv2.cvtColor(kort, cv2.COLOR_RGB2BGR), namn)
        for bredd in (1600, 1540, 1480, 1420):
            fri = frilagg.fristall(varm(kort), mask, bredd, mark=56 / bredd, luft=.03)
            if fri.shape[0] <= V.FORM[form]:
                break
        yield f"{namn}-fri", V.duk(fri, form), 90


@recept
def genomlysta(m):
    """Röntgenbilderna. Kör `genomlys.py` och `genomlys_ovan.py` först. Ballerinan står från sidan på skoväggen, så Torg och Vals får sin lampa därifrån."""
    import skofarg
    import skovagg as V
    for namn in V.FORMER:
        if namn != "ballerina":
            yield f"{namn}-rontgen", las(m / f"{namn}-rontgen.png"), 93
    kort = np.clip(las(m / "ballerina-stor.png") * V.VARMT, 0, 255).astype(np.uint8)
    yield "torg-dag", kort, 86
    # bara det vinröda färgas om, inte sulan och fodret
    import konturer as K
    rott = cv2.GaussianBlur(cv2.morphologyEx(K.vinrott(kort).astype(np.float32), cv2.MORPH_CLOSE, np.ones((25, 25))), (0, 0), 1.6)
    yield "vals-dag", skofarg.farga(kort, np.clip(V.sko_mask(cv2.cvtColor(kort, cv2.COLOR_RGB2BGR), "ballerina") * rott, 0, 1), "svart"), 86
    yield "ballerina-rontgen", las(m / "ballerina-rontgen.png"), 93
    for f in sorted(m.glob("ovan-*.png")):
        if f.stem not in ("ovan-a", "ovan-b", "ovan-sko", "ovan-fot"):
            yield f.stem, cv2.cvtColor(cv2.imread(str(f), cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA), 84


@recept
def delning(m):
    # Bilden som syns när någon delar en länk. 1200 x 630, beskuren kring skon.
    b = skala(las(m / "hero-a.png"), 1500)
    h, w = b.shape[:2]
    b = b[int(h * .17):int(h * .17) + 630, w - 1200:]
    cv2.imwrite(str(UT.parent / "delning.jpg"), cv2.cvtColor(b, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 88])
    return
    yield


def kor(arg):
    n, m = arg
    return [skriv(*x) for x in RECEPT[n](m)]


if __name__ == "__main__":
    m = Path(sys.argv[1])
    namn = sys.argv[2:] or list(RECEPT)
    with ProcessPoolExecutor(3) as p:
        for r in p.map(kor, [(n, m) for n in namn]):
            print("\n".join(r))
