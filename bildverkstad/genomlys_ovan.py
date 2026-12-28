"""Skorna genomlysta uppifrån, en bild per sort. Bilderna är måttsatta: 350 x 140 mm, åtta punkter per millimeter.

    python genomlys_ovan.py <mapp> [sort…]

Alla skor är 280 mm långa inuti och har hälen i x = 0. Uppåt i bilden är insidan av foten. Sneakerns bild är ett foto, de här
är uträknade med samma täthet som `genomlys.py`. Skriver också konturerna till `ovan-konturer.json`, som `paket/design/src/banor.ts` hämtar.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

import genomlys as G

ROT = Path(__file__).resolve().parent.parent
M = 8                    # punkter per mm
G.N = 2800
G._tavla = np.zeros((G.N, G.N), np.uint8)
X, Y = np.meshgrid(np.arange(G.N) / M - 20, (np.arange(G.N) - 840) / M - 70)
rng = np.random.default_rng(5)


def P(p):
    p = np.asarray(p, float)
    return np.stack([(p[:, 0] + 20) * M, (p[:, 1] + 70) * M + 840], 1)


def _bas():
    """Konturen av den riktiga sneakern, ur fotot. Den börjar vid hälen och går medsols, insidan först."""
    a = cv2.imread(str(ROT / "apps/webb/public/bilder/ovan-sko.webp"), cv2.IMREAD_UNCHANGED)[..., 3]
    k, _ = cv2.findContours(cv2.morphologyEx((a > 60).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((41, 41), np.uint8)), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    k = max(k, key=cv2.contourArea)[:, 0].astype(float) / M - [20, 70]
    k = np.roll(k, -int(np.argmin(k[:, 0])), 0)
    k = k if k[len(k) // 4, 1] < 0 else np.roll(k[::-1], 1, 0)
    n = len(k)
    w = np.hanning(301) / np.hanning(301).sum()
    k = np.stack([np.convolve(np.r_[k[-300:, i], k[:, i], k[:300, i]], w, "same")[300:-300] for i in (0, 1)], 1)
    return k[np.linspace(0, n, 181)[:-1].astype(int)]


BAS = _bas()


def form(bredd=1., ta=0., spets=0., hal=0., midja=0., halbredd=0.):
    """Sneakerns kontur med annan bredd, spetsigare tå (0 till 1), längre spets i mm, utställd häl och smalare midja."""
    p = BAS.copy()
    x = p[:, 0]
    p[:, 1] *= bredd
    t = np.clip((x - 185) / 100, 0, 1)
    mitt = 3 * t
    p[:, 1] = mitt + (p[:, 1] - mitt) * (1 - ta * t ** 1.6)
    p[:, 0] += spets * t ** 2
    h = np.clip((60 - x) / 60, 0, 1)
    p[:, 0] -= hal * h ** 2
    p[:, 1] += np.sign(p[:, 1]) * halbredd * h * (1 - h * .5) * np.clip(np.abs(p[:, 1]) / 20, 0, 1)
    p[:, 1] *= 1 - midja * np.exp(-((x - 105) / 45) ** 2)
    return p


def tat(p, steg=2.):
    """Sluten kontur i punkter, jämnt delad."""
    return G.kurva(P(np.vstack([p, p[:1]])), steg, True)


def linje(p, rak=False):
    return G.kurva(P(p), rak=rak)


def ring(cx, cy, rx, ry, kub=2.3, n=90):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    c, s = np.cos(a), np.sin(a)
    return np.stack([cx + rx * np.sign(c) * np.abs(c) ** (2 / kub), cy + ry * np.sign(s) * np.abs(s) ** (2 / kub)], 1)


def krympt(p, mm):
    q = tat(p)
    m = cv2.erode((G.yta(q) > .5).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(mm * M) + 1,) * 2)) if mm > 0 else (G.yta(q) > .5).astype(np.uint8)
    k, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    k = max(k, key=cv2.contourArea)[:, 0].astype(float)
    for i in (0, 1):
        k[:, i] = np.convolve(np.r_[k[-20:, i], k[:, i], k[:20, i]], np.hanning(41) / np.hanning(41).sum(), "same")[20:-20]
    return G.kurva(np.vstack([k, k[:1]]), 2., rak=True)


class Ritning:
    def __init__(self, kontur, grund=.15, kant=.12, vagg=3.2, R=13):
        self.k = kontur
        self.q = tat(kontur)
        self.m = G.yta(self.q)
        self.D = G.skal(self.m, grund, kant, vagg * M, R * M) + G.streck(self.q, 5, True) * .5

    def yta(self, p, tathet, kant=.2, slut=True):
        q = tat(np.asarray(p, float)) if slut else P(p)
        m = G.yta(q)
        self.D += m * tathet + G.streck(q, 3.5, True) * kant
        return m

    def linje(self, p, styrka=.3, w=4, rak=False, klipp=True):
        self.D += G.streck(linje(p, rak), w) * styrka * (self.m if klipp else 1)

    def som(self, p, styrka=.5, dubbel=False, rak=False, sluten=False):
        q = tat(np.asarray(p, float)) if sluten else linje(p, rak)
        for d in ((9, -9) if dubbel else (0,)):
            self.D += G.stygn(G.sidled(q, d), 4, 18, 9) * styrka * self.m

    def rand(self, mm, styrka=.55):
        self.D += G.stygn(krympt(self.k, mm), 5, 20, 11) * styrka

    def innersula(self, mm=6):
        self.D += G.streck(krympt(self.k, mm), 4) * .24

    def oppning(self, p, tjock=2.2, styrka=.34):
        styrka *= 1.35
        """Skaftets kant: väggen står rakt upp, så strålen går längs med lädret."""
        q = tat(np.asarray(p, float))
        self.D += G.mjuk(G.streck(q, tjock * M), 2) * styrka + G.streck(q, 4) * .35
        return q

    def klack(self, fram=66, spik=0, styrka=.16):
        m = self.m * G.mjuk((X < fram - 7 * (1 - (Y / 34) ** 2)).astype(np.float32), 1.2)
        self.D += m * styrka
        y = np.linspace(-33, 33, 30)
        self.linje([(fram - 7 * (1 - (v / 34) ** 2), v) for v in y], .3, 4)
        if spik:
            k = krympt(self.k, 9)
            k = k[(k[:, 0] / M - 20) < fram - 12]
            k = k[np.argsort(np.unwrap(np.arctan2(k[:, 1] / M - 105 - 70, k[:, 0] / M - 20 - 40)))]
            for i in np.linspace(0, len(k) - 1, spik).astype(int):
                self.prick(k[i], 7, 2.2, True)

    def prick(self, p, r, styrka=2., punkter=False):
        c = p if punkter else P([p])[0]
        m = np.zeros_like(self.D)
        cv2.circle(m, tuple(int(v) for v in c), r, styrka, -1, cv2.LINE_AA)
        self.D += G.mjuk(m, .8)

    def ogla(self, p, r=16):
        c = tuple(int(v) for v in P([p])[0])
        m = np.zeros_like(self.D)
        cv2.circle(m, c, r, 1.5, 9, cv2.LINE_AA)
        self.D += G.mjuk(m, .8)

    def fjader(self, x0=58, x1=165, w=9):
        q = linje([(x0, 1), ((x0 + x1) / 2, 0), (x1, -2)])
        self.D += G.streck(q, w * 2.4) * .5 + G.streck(q, 4) * .4

    def snore(self, a, b, w=36):
        q = linje([a, b], True)
        m = G.streck(q, w)
        fl = np.zeros_like(self.D)
        for i in range(0, len(q) - 8, 9):
            v = w * .36 * (1 if (i // 9) % 2 else -1)
            cv2.line(fl, tuple(int(c) for c in G.sidled(q, -v)[i]), tuple(int(c) for c in G.sidled(q, v)[min(i + 8, len(q) - 1)]), 1, 3, cv2.LINE_AA)
        self.D += m * .42 + fl * m * .22 + (m - cv2.erode(m, np.ones((7, 7)))) * .22

    def kors(self, par, w=36):
        """Kryssade snören mellan öljettparen, från tån och upp."""
        for (a, b), (c, d) in zip(par, par[1:]):
            self.snore(a, d, w)
            self.snore(b, c, w)
        self.snore(par[0][0], par[0][1], w)

    def spanne(self, x, y, b, h, vrid=0, w=11, pinne=True):
        a = np.radians(vrid)
        R = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
        hor = np.array([(-b, -h), (b, -h), (b, h), (-b, h)]) / 2 @ R.T + [x, y]
        m = G.mjuk(G.streck(P(hor), w, True), 1) * 2.2
        if pinne:
            m = np.maximum(m, G.streck(P(np.array([(0, -h), (0, h)]) / 2 @ R.T + [x, y]), 8) * 2)
        self.D += m

    def klotsar(self, mm=9, langd=26, styrka=.16):
        """Mönstret under en grov sula: klossar längs kanten."""
        a, b = krympt(self.k, .8), None
        b = krympt(self.k, mm)
        for i in range(0, len(a) - langd, int(langd * 1.55)):
            c = b[np.argmin(((b - a[i]) ** 2).sum(1))]
            d = b[np.argmin(((b - a[i + langd]) ** 2).sum(1))]
            m = G.yta(np.array([a[i], a[i + langd], d, c]))
            self.D += m * styrka

    def korn(self, m, storlek, andel, styrka):
        self.D += G.prickar(m, storlek, andel, .5) * styrka


def kanga():
    r = Ritning(form(1.0, 0, 2, 0, 0, 1), .17)
    r.klotsar(); r.innersula(7); r.klack(68, 0, .08)
    r.oppning(ring(50, 0, 50, 35), 3.4, .26); r.oppning(ring(50, 0, 43, 28), 1.5, .16)
    r.yta([(90, -17), (130, -18), (190, -20), (196, 0), (190, 20), (130, 18), (90, 17), (84, 0)], .06, .16)
    par = [((x, -17 - i * .5), (x, 17 + i * .5)) for i, x in enumerate((188, 170, 152, 134, 116, 98))]
    r.kors(par)
    for a, b in par:
        r.ogla(a); r.ogla(b)
    r.som([(200, -46), (214, -20), (217, 0), (214, 20), (202, 42)], .5, True)
    r.som([(84, -36), (110, -28), (150, -26), (192, -28), (203, -38)], .45); r.som([(84, 36), (110, 28), (150, 26), (192, 28), (203, 36)], .45)
    r.fjader(60, 150)
    return r


def stovel():
    r = Ritning(form(.95, .05, 3), .15)
    r.rand(3.4); r.innersula(7); r.klack(66, 11); r.fjader()
    r.oppning(ring(58, 0, 64, 44), 3, .3); r.oppning(ring(58, 0, 58, 38), 1.4, .14)
    for y in (-1, 1):
        r.yta([(48, 47 * y), (70, 47 * y), (70, 33 * y), (48, 33 * y)], .14, .2, False)
        r.som([(59, 32 * y), (62, 16 * y), (63, 30 * y)], 0)
    r.som([(118, -36), (136, -18), (141, 0), (136, 18), (118, 36)], .5, True)
    return r


def gummistovel():
    r = Ritning(form(1.0, 0, 2, 0, 0, 1), .21, .14, 4.4)
    r.klotsar(10, 34, .15); r.innersula(8); r.klack(66, 0, .12)
    r.oppning(ring(58, 0, 66, 46), 4.6, .34); r.oppning(ring(58, 0, 57, 38), 1.4, .12)
    r.linje([(204, -48), (221, -24), (226, 0), (221, 24), (207, 44)], .3, 5)
    r.linje([(122, -34), (142, -20), (149, 0), (142, 20), (122, 34)], .22, 4)
    # Remmen och spännet sitter på skaftets utsida. Uppifrån syns de på högkant: en rem längs väggen, och ramen som ett smalt streck med en stolpe i var ände.
    def utanpa(x0, x1, mm):
        q = linje([(x, 46 * (1 - abs((x - 58) / 66) ** 2.3) ** (1 / 2.3)) for x in np.linspace(x0, x1, 14)])
        return G.sidled(q, mm * M) if G.sidled(q, mm * M)[:, 1].mean() > q[:, 1].mean() else G.sidled(q, -mm * M)
    r.D += G.mjuk(G.streck(utanpa(26, 98, 3.4), 2.4 * M), 1.5) * .3 + G.streck(utanpa(26, 98, 4.7), 3) * .3
    ram = utanpa(49, 66, 5.6)
    r.D += G.mjuk(G.streck(ram, 1.7 * M), 1.2) * 1.3
    for p in (ram[0], ram[-1]):
        r.prick(p, round(1.25 * M), 1.6, True)
    r.D += G.mjuk(G.streck(utanpa(83, 89, 5.4), 1.9 * M), 1.2) * 1.2
    return r


def loafer():
    r = Ritning(form(.93, .06, 4), .14)
    r.rand(3.2); r.innersula(6.5); r.klack(64, 11); r.fjader()
    r.oppning([(1, 0), (4, -16), (18, -26), (50, -31), (90, -31), (125, -29), (146, -22), (152, 0), (146, 22), (125, 28), (90, 29), (50, 29), (18, 25), (4, 16)], 2, .3)
    apron = [(132, -35), (170, -38), (210, -35), (243, -25), (260, -6), (262, 6), (250, 22), (222, 33), (180, 35), (134, 33)]
    q = linje(apron)
    r.D += G.streck(q, 6) * .3
    for i in range(0, len(q) - 1, 21):
        r.D += G.streck([G.sidled(q, 26)[i], G.sidled(q, -22)[i]], 8) * .2
    r.yta([(150, -44), (182, -46), (186, -20), (187, 0), (186, 20), (182, 41), (150, 39), (146, 20), (145, 0), (146, -20)], .11, .24)
    r.linje([(166, -13), (170, 0), (166, 13)], -.2, 20); r.linje([(166, -14), (170, 0), (166, 14)], .1, 4)
    r.som([(151, -40), (149, -20), (148, 0), (149, 20), (151, 36)], .45); r.som([(180, -42), (183, -20), (184, 0), (183, 20), (180, 38)], .45)
    return r


def finsko():
    r = Ritning(form(.93, .12, 8), .14)
    r.rand(3.2); r.innersula(6.5); r.klack(64, 13); r.fjader()
    r.oppning([(1, 0), (4, -16), (18, -26), (50, -30), (84, -27), (104, -18), (110, 0), (104, 18), (84, 26), (50, 28), (18, 25), (4, 16)], 2, .3)
    r.yta([(98, -12), (170, -13), (176, 0), (170, 13), (98, 12), (92, 0)], .06, .14)
    for y in (-1, 1):
        r.som([(96, 10 * y), (130, 9.5 * y), (168, 10 * y), (181, 16 * y), (186, 28 * y), (184, 40 * y)], .5, True)
    for x in (112, 125, 138, 151, 164):
        r.snore((x, -17), (x + 1.5, 17), 26)
        r.ogla((x, -18), 14); r.ogla((x, 18), 14)
    r.D += r.m * G.mjuk((X > 236 + 6 * (Y / 30) ** 2).astype(np.float32), 5) * .07
    return r


def ballerina():
    r = Ritning(form(.89, .05, 0), .12, .12, 2.2, 11)
    r.innersula(5); r.klack(58, 0, .10); r.fjader(62, 140, 6)
    opp = [(2, 0), (4, -14), (16, -24), (46, -29), (90, -30), (140, -34), (176, -34), (200, -24), (209, -4), (204, 16), (182, 29), (140, 31), (90, 27), (46, 27), (16, 23), (4, 14)]
    r.oppning(opp, 1.8, .3)
    r.som((np.array(opp, float) - [104, 0]) * [1.045, 1.13] + [104, 0], .5, sluten=True)
    for s in (-1, 1):
        r.yta([(214, -3), (208, -3 + 9 * s), (211, -3 + 20 * s), (221, -3 + 22 * s), (225, -3 + 12 * s), (219, -3 + 2 * s)], .16, .26)
        r.linje([(217, -3 + 3 * s), (232, -3 + 9 * s), (240, -3 + 15 * s)], .3, 12)
    r.yta(ring(216, -3, 5, 4.4), .24, .26)
    return r


def pump():
    r = Ritning(form(.88, .28, 12, 0, .06), .12, .12, 2, 11)
    r.innersula(5); r.fjader(12, 158, 10)
    opp = [(2, 0), (4, -14), (16, -23), (46, -27), (90, -28), (140, -32), (172, -31), (194, -21), (203, -4), (198, 13), (178, 25), (140, 28), (90, 25), (46, 25), (16, 22), (4, 14)]
    r.oppning(opp, 1.6, .3)
    r.som((np.array(opp, float) - [102, 0]) * [1.04, 1.12] + [102, 0], .5, sluten=True)
    r.yta([(1, -13), (18, -15), (30, -8), (32, 0), (30, 8), (18, 15), (1, 13), (-2, 0)], .34, .3)
    r.yta([(4, -6), (13, -7), (17, 0), (13, 7), (4, 6), (2, 0)], .5, .4)
    r.D += G.mjuk(G.streck(tat(ring(10, 0, 3.6, 3.6)), 9, True), 1) * 1.6
    for p in ((22, -8), (22, 8), (28, 0)):
        r.prick(p, 7)
    return r


def lopsko():
    r = Ritning(form(.98, .04, 4, 5, .08, 3), .13, .10, 3, 15)
    s = G.yta(krympt(r.k, 9))
    fro = np.ones((G.N, G.N), np.uint8)
    gx, gy = np.meshgrid(np.arange(0, G.N, 34), np.arange(0, G.N, 31))
    px = np.clip(gx + rng.integers(-11, 12, gx.shape), 0, G.N - 1), np.clip(gy + rng.integers(-11, 12, gy.shape), 0, G.N - 1)
    fro[px[1], px[0]] = 0
    _, et = cv2.distanceTransformWithLabels(fro, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    v = ((et != np.roll(et, 1, 0)) | (et != np.roll(et, 1, 1))).astype(np.float32)
    r.D += (r.m - s * .72) * np.clip(G.mjuk(v, 1.6) * 2.4, 0, 1) * .13
    r.D += G.streck(krympt(r.k, 9), 4) * .2
    r.oppning(ring(48, 0, 45, 27), 2.6, .2); r.oppning(ring(48, 0, 39, 21), 1.2, .12)
    for i in range(-10, 11):
        a = i / 10 * np.pi
        r.linje([(48 + 38 * np.cos(a), 20 * np.sin(a)), (48 + 45 * np.cos(a), 27 * np.sin(a))], .12, 4, True)
    r.linje([(66, -40), (40, -34), (6, -20), (-1, 0), (6, 20), (40, 34), (66, 39)], .24, 5)
    r.yta([(94, -13), (182, -16), (188, 0), (182, 16), (94, 13), (88, 0)], .05, .14)
    par = [((x, -15), (x, 15)) for x in (180, 162, 144, 126, 108)]
    r.kors(par, 30)
    maska = (np.sin(X * 2 * np.pi / 1.9 + Y * 1.2) * np.sin(Y * 2 * np.pi / 1.9) > .35).astype(np.float32)
    r.D += s * G.mjuk(maska, 1) * .05 * np.clip((X - 90) / 30, 0, 1)
    return r


def _korkbadd():
    r = Ritning(form(.98, -.04, 2, 0, -.03, 1), .15, .10, 3.4, 12)
    i = G.yta(krympt(r.k, 7))
    r.korn((r.m - i).clip(0, 1), 3.6, .34, .34)
    r.korn(i, 3.2, .16, .12)
    r.D += G.streck(krympt(r.k, 7), 5) * .28
    r.linje([(196, -30), (190, -14), (194, 0), (190, 14), (198, 30)], .16, 26)      # tågreppet
    r.linje([(40, -20), (60, -24), (84, -20)], .08, 30)
    return r


def sandal():
    r = _korkbadd()
    for p in ([(94, -52), (118, -53), (146, -54), (150, -24), (150, 0), (147, 24), (140, 47), (112, 46), (90, 43), (98, 20), (101, 0), (99, -24)],
              [(168, -56), (190, -57), (212, -55), (214, -28), (215, 0), (214, 24), (208, 47), (186, 49), (162, 48), (168, 22), (170, 0), (169, -28)]):
        m = G.yta(tat(np.asarray(p, float))) * G.yta(krympt(r.k, 0))
        r.D += m * .24 + (cv2.dilate(m, np.ones((5, 5))) - m) * .5
    for x, y in ((124, 20), (191, 20)):
        r.yta([(x - 15, y - 20), (x + 15, y - 20), (x + 16, y), (x + 14, y + 22), (x - 14, y + 22), (x - 16, y)], .10, .22)
        r.spanne(x, y, 33, 22, 0, 15)
        for d in (-11, -16, 13, 18):
            r.prick((x, y + d), 5, -.12)
    return r


def toffla():
    r = _korkbadd()
    ov = krympt(r.k, 1.5)
    kant = linje([(84, -60), (98, -42), (120, -26), (132, -8), (136, 0), (131, 10), (116, 26), (94, 38), (78, 60)])
    m = r.m * G.yta(np.concatenate([kant, P([(320, 60), (320, -60)])]))
    r.D += m * .13 + G.streck(kant, 5) * .4 * r.m + G.skal(m, 0, .05, 3 * M, 14 * M)
    r.som([(96, -52), (106, -40), (126, -24), (139, -6), (143, 0), (138, 11), (122, 29), (103, 41), (92, 52)], .45)
    r.linje([(136, 0), (152, -1), (166, 0)], .3, 5)
    m = G.yta(tat(np.array([(118, -56), (138, -56), (142, -10), (142, 16), (136, 54), (114, 54), (118, 18), (120, -10)], float))) * r.m
    r.D += m * .16 + (cv2.dilate(m, np.ones((5, 5))) - m) * .45
    r.spanne(129, 22, 30, 22, 0, 12)
    return r


SORTER = {f.__name__: f for f in (kanga, stovel, gummistovel, loafer, finsko, ballerina, pump, lopsko, sandal, toffla)}


def bild(r):
    D = G.mjuk(np.clip(r.D, 0, None), .7)
    v = 1 - np.exp(-D * 1.15)
    v = v[840:1960]
    farg = np.stack([np.interp(v, [0, .55, 1], f) for f in ((106, 178, 250), (144, 204, 252), (236, 254, 255))], -1)
    return np.concatenate([farg, (np.clip(v * 1.35, 0, 1) ** .9 * 255)[..., None]], -1).astype(np.uint8)


if __name__ == "__main__":
    ut = Path(sys.argv[1])
    konturer = {}
    for n in sys.argv[2:] or SORTER:
        r = SORTER[n]()
        b = bild(r)
        cv2.imwrite(str(ut / f"ovan-{n}.png"), cv2.cvtColor(b, cv2.COLOR_RGBA2BGRA))
        q = r.k[::2]
        konturer[n] = "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in q) + "Z"
        print(n, flush=True)
    if len(konturer) == len(SORTER):
        konturer["sneaker"] = "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in BAS[::2]) + "Z"
        (ut / "ovan-konturer.json").write_text(json.dumps(konturer))
