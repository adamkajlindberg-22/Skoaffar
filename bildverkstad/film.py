"""Gör om en filmad övergång till bildrutor som följer skrollen.

    python film.py <mapp med mastrar> [vaggen-bred vaggen-hog isar-bred isar-hog]

Kameran står helt stilla i filmerna. Därför räcker det att skicka små bildrutor: de finaste
detaljerna finns redan i stillbilderna som visas före och efter, och läggs tillbaka i webbläsaren
(se apps/webb/src/komponenter/Film.tsx). Under varje bildruta ligger två små masker, sida vid sida:
hur mycket av startbildens respektive slutbildens detaljer som ska läggas på i varje punkt.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

from bilder import forlang, las, natt, patioblatt

ROT = Path(__file__).resolve().parent.parent / "apps/webb/public/film"
FILMER = {
    # film: (startbild, slutbild, rutans bredd, antal rutor, delar som rör sig)
    "vaggen-bred": ("hero-a", "rontgen-b", 1280, 60, False),
    "vaggen-hog": ("hog-a", "hog-r-b", 648, 60, False),
    "isar-bred": ("isar-hel", "isar-b", 1920, 84, True),
    "isar-hog": ("isarhog-hel", "isarhog-a", 1080, 84, True),
}
# Var etiketternas linjer börjar i slutbilden, i procent av bredd och höjd. Avläst i bilderna.
DELAR = {"isar": {
    "snoren": {"bred": [59, 24], "hog": [66, 36]},
    "ovandel": {"bred": [66, 48.5], "hog": [70, 48]},
    "innersula": {"bred": [69, 67], "hog": [70, 59.5]},
    "yttersula": {"bred": [70, 82], "hog": [70, 69]},
}}
LAG = 960  # stillbilden delas i grovt och fint vid den här bredden


def ned(b, bredd):
    h = round(b.shape[0] * bredd / b.shape[1])
    return cv2.resize(b, (bredd, h), interpolation=cv2.INTER_AREA)


def upp(b, som):
    return cv2.resize(b, (som.shape[1], som.shape[0]), interpolation=cv2.INTER_LINEAR)


def jamn(v, lag, hog):
    t = np.clip((v - lag) / (hog - lag), 0, 1)
    return t * t * (3 - 2 * t)


def mjuk(m, s):
    return cv2.GaussianBlur(m, (0, 0), s)


def grad(b):
    return cv2.cvtColor(np.clip(b, 0, 255).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)


class Ljus:
    """Färgsätter övergången från dag till röntgen och mäter vilka detaljer som syns i varje ruta."""

    def __init__(self, f0, f1, A, Z):
        self.lag = np.percentile(grad(f1), 6) / 255
        self.g0, self.g1 = grad(f0), grad(f1)
        self.s0, self.s1 = (mjuk(np.ptp(x, axis=2), 1.2) for x in (f0, f1))
        self.neutral = 1 - jamn(self.s0, 35, 75)
        self.vagg = (self.neutral > .9) & (self.g0 > 140) & (self.g1 < 60)
        b0, b1 = self.dag(f0), self.natt(f1)
        self.avA, self.avZ = mjuk(A - b0, 6), mjuk(Z - b1, 6)
        self.h0, self.h1 = self.fint(grad(b0)), self.fint(grad(b1))
        self.v00, self.v11, self.v01 = mjuk(self.h0 ** 2, 5), mjuk(self.h1 ** 2, 5), mjuk(self.h0 * self.h1, 5)
        self.lz = mjuk(grad(b1), 2)

    dag = staticmethod(lambda b: patioblatt(np.clip(b, 0, 255).astype(np.uint8)).astype(np.float32))
    fint = staticmethod(lambda g: g - mjuk(g, 6))

    def natt(self, b):
        return natt(np.clip(b, 0, 255).astype(np.uint8), lag=self.lag).astype(np.float32)

    def satt(self, F, L, p):
        g = grad(L)
        # Hur långt rummet har mörknat, mätt på väggen. Målade och bruna ytor följer sin egen färg.
        m = float(np.clip(np.median((self.g0 - g)[self.vagg] / (self.g0 - self.g1)[self.vagg]), 0, 1))
        rum = m * m * (3 - 2 * m)
        egen = np.clip((self.s0 - mjuk(np.ptp(L, axis=2), 1.2)) / np.maximum(self.s0 - self.s1, 12), 0, 1)
        w = mjuk(self.neutral * rum + (1 - self.neutral) * egen, 2)
        W = upp(w, F)[..., None]
        G = self.dag(F) * (1 - W) + self.natt(F) * W
        G += upp(self.avA, F) * (1 - p) ** 2 + upp(self.avZ, F) * p ** 2
        # Hur starkt varje stillbilds struktur syns här och nu. Löses punkt för punkt mot båda bilderna samtidigt.
        gl = grad(ned(G, L.shape[1]))
        h = self.fint(gl)
        c0, c1 = mjuk(h * self.h0, 5), mjuk(h * self.h1, 5)
        e = 14.0
        lik = np.exp(-((mjuk(gl, 2) - self.lz) / 34) ** 2)
        p0 = (1 - w) * np.clip(mjuk(g, 2) / (mjuk(self.g0, 2) + 4), 0, 1)
        p1 = w * lik
        a00, a11, b0, b1 = self.v00 + e, self.v11 + e, c0 + e * p0, c1 + e * p1
        det = np.maximum(a00 * a11 - self.v01 ** 2, 1e-3)
        wa = (b0 * a11 - b1 * self.v01) / det
        wz = (b1 * a00 - b0 * self.v01) / det
        return G, np.clip(mjuk(wa, 1.5), 0, 1), np.clip(mjuk(wz, 1.5), 0, 1)


def kor(namn, mapp):
    start, slut, bredd, antal, ror = FILMER[namn]
    film, form = namn.rsplit("-", 1)
    ut = ROT / film / form
    ut.mkdir(parents=True, exist_ok=True)
    for f in ut.glob("*.webp"):
        f.unlink()

    ra, rz = las(mapp / f"{start}.png"), las(mapp / f"{slut}.png")
    fa, fz = patioblatt(ra), (patioblatt(rz) if ror else natt(rz))
    if film == "vaggen" and form == "hog":
        ra, rz, fa, fz = (forlang(x) for x in (ra, rz, fa, fz))
    lag = min(LAG, bredd)
    A, Z = (ned(x, lag).astype(np.float32) for x in (fa, fz))
    rA, rZ = (ned(x, lag).astype(np.float32) for x in (ra, rz))

    c = cv2.VideoCapture(str(mapp / f"{namn}-4k.mp4"))
    R = []
    while True:
        ok, f = c.read()
        if not ok:
            break
        f = cv2.cvtColor(f, cv2.COLOR_BGR2RGB)
        if film == "vaggen" and form == "hog":
            f = forlang(f)
        R.append(ned(f, bredd))

    # Jämn takt: lika mycket händer i varje steg av skrollen, utan döda stunder i början och slutet.
    sma = [cv2.resize(cv2.cvtColor(r, cv2.COLOR_RGB2GRAY), (240, 240 * r.shape[0] // r.shape[1])).astype(np.float32) for r in R]
    d = np.array([np.abs(a - b).mean() for a, b in zip(sma[1:], sma[2:])])
    d = np.convolve(np.pad(d, 3, "edge"), np.ones(7) / 7, "valid")
    vikt = np.concatenate([[0], np.cumsum(np.clip(d - np.percentile(d, 12), 0, None) ** 0.6 + 0.03 * d.max() ** 0.6)])
    val = np.interp(np.linspace(0, vikt[-1], antal), vikt, np.arange(1, len(R)))
    if ror:
        val = val.round()

    # Filmens egen första och sista ruta skiljer sig en aning i färg från fotona. Skillnaden räknas bort.
    f0 = np.mean([ned(R[i], lag) for i in (1, 2, 3)], 0).astype(np.float32)
    f1 = np.mean([ned(R[i], lag) for i in (-4, -3, -2)], 0).astype(np.float32)

    vikter = 0
    if not ror:
        ljus = Ljus(f0, f1, A, Z)
    for n, t in enumerate(val):
        i = int(t); s = t - i
        F = R[i].astype(np.float32) if s < 1e-3 else R[i].astype(np.float32) * (1 - s) + R[min(i + 1, len(R) - 1)].astype(np.float32) * s
        L = ned(F, lag)
        if ror:
            da, dz = (mjuk(np.abs(L - x).max(2), 1.6) for x in (f0, f1))
            wa, wz = 1 - jamn(da, 5, 15), 1 - jamn(dz, 5, 15)
            p = n / (antal - 1)
            sm = np.maximum(wa + wz, 1e-4)
            tot = np.maximum(wa, wz)
            wa, wz = tot * (wa * (1 - p) + 1e-5) / (wa * (1 - p) + wz * p + 2e-5), tot * (wz * p + 1e-5) / (wa * (1 - p) + wz * p + 2e-5)
            F = patioblatt(np.clip(F, 0, 255).astype(np.uint8)).astype(np.float32)
            WA, WZ = (upp(w, F)[..., None] for w in (wa, wz))
            fast = np.clip(WA + WZ, 0, 1)
            lugn = upp(A, F) * WA / np.maximum(WA + WZ, 1e-4) + upp(Z, F) * WZ / np.maximum(WA + WZ, 1e-4)
            G = F * (1 - fast) + lugn * fast
        else:
            G, wa, wz = ljus.satt(F, L, n / (antal - 1))
        if n == 0:
            G, wa, wz = upp(A, F), np.ones_like(wa), np.zeros_like(wz)
        if n == antal - 1:
            G, wa, wz = upp(Z, F), np.zeros_like(wa), np.ones_like(wz)
        h, b = G.shape[:2]
        mb, mh = b // 2, h // 4
        remsa = np.concatenate([cv2.resize(w, (mb, mh), interpolation=cv2.INTER_AREA) for w in (wa, wz)], 1)
        remsa = np.repeat((np.clip(remsa, 0, 1) * 255)[..., None], 3, 2)
        ruta = np.clip(np.concatenate([G, remsa]), 0, 255).astype(np.uint8)
        p = ut / f"{n + 1:03d}.webp"
        cv2.imwrite(str(p), cv2.cvtColor(ruta, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, 76 if ror else 84])
        vikter += p.stat().st_size
    return namn, form, {"b": bredd, "h": h}, antal, vikter


if __name__ == "__main__":
    mapp = Path(sys.argv[1])
    namn = sys.argv[2:] or list(FILMER)
    with ProcessPoolExecutor(3) as p:
        for n, form, matt, antal, vikt in p.map(kor, namn, [mapp] * len(namn)):
            film = n.rsplit("-", 1)[0]
            fil = ROT / film / "manifest.json"
            karta = json.loads(fil.read_text()) if fil.exists() else {}
            karta["antal"] = antal
            karta[form] = matt
            karta["tona"] = not FILMER[n][4]
            if film in DELAR:
                karta["delar"] = DELAR[film]
            fil.write_text(json.dumps(karta, ensure_ascii=False, indent=1) + "\n")
            print(n, matt, antal, "rutor", vikt // 1024, "kB")
