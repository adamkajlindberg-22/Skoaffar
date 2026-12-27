"""Kardua 3D: skons grundform (läst och ovandelsyta) som ren matematik, utan Blender.

Alla mått i millimeter. x = längd (häl -, tå +), y = bredd (utsida/lateral -, insida/medial +),
z = höjd. Höger sko, så utsidan vetter mot kameran som står på -y.

Ovandelen är en ring: u går runt sulkanten (0 = hälen bak, via utsidan till tån och tillbaka på
insidan), w går från sulkanten (0) till skaftkanten (1), jämnt fördelad i verklig längd.
"""
import numpy as np
from scipy.interpolate import CubicSpline, BSpline, RectBivariateSpline
from scipy.spatial import cKDTree


def norm(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def lin(h):
    """'#RRGGBB' -> linjära färgvärden."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)


def steg(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def gauss(x, m, s):
    return np.exp(-0.5 * ((x - m) / s) ** 2)


def brus(P, skala, fro=0, okt=3):
    """Mjukt deterministiskt brus (summa av sinusvågor i slumpade riktningar). P: (...,3) i mm."""
    r = np.random.default_rng(fro)
    ut = np.zeros(P.shape[:-1])
    amp = 1.0
    for o in range(okt):
        for _ in range(7):
            k = r.normal(size=3)
            k *= 2 * np.pi / (skala * r.uniform(0.7, 1.5)) / np.linalg.norm(k)
            ut += amp * np.sin(P @ k + r.uniform(0, 6.283))
        amp *= 0.5
        skala *= 0.5
    return ut / 5.0


# ---------------------------------------------------------------------------
# Tabeller. Varje rad: sulkant (x,y) | skaftkant (x,y,z) | skaftkantens normal | k1 h1 k2 m2 n2 L3 q3
# k1,h1: första styrraden ut/upp. k2,m2,n2: skuldran (ut, inåt mot kanten, höjdandel).
# L3: tangentlängd vid kanten, q3: hur mycket ytan nyper in strax under kanten.
# ---------------------------------------------------------------------------
# Mått tagna från fotoreferensen av Omväg: låg tåbox, lutande vrist, hög hälkappa.
LAGSKO = [
    (-136, 0, -123.5, 0, 91, -1, 0, 0.42, 3.2, 17, 3.2, 0.08, 0.55, 18, -1.6),
    (-122, -23.5, -118.5, -16.5, 88, -0.72, -0.7, 0.4, 3.6, 17, 3.8, 0.08, 0.55, 17, -1.5),
    (-98, -33, -103, -27.8, 71.5, -0.12, -1, 0.32, 4.0, 15, 5, 0.08, 0.54, 14, -1.2),
    (-62, -35, -79, -32.6, 64.8, 0, -1, 0.3, 4.2, 15, 5.5, 0.07, 0.56, 12, -1.0),
    (-25, -36.5, -51, -31.5, 73.2, 0.05, -0.95, 0.3, 4.6, 15, 5.2, 0.12, 0.6, 14, 0),
    (2, -39, -23, -20, 90.5, 0.2, -0.77, 0.6, 4.8, 14, 4, 0.2, 0.66, 17, 0),
    (25, -43, 1, -16, 81.5, 0.32, -0.62, 0.72, 4.8, 13, 3, 0.23, 0.68, 17, 0),
    (47, -46.5, 27, -13.6, 70.4, 0.36, -0.52, 0.78, 4.6, 12, 2.2, 0.25, 0.68, 17, 0),
    (69, -47, 52, -11, 59.3, 0.36, -0.44, 0.83, 4.4, 11, 1.5, 0.25, 0.68, 17, 0),
    (94, -42.5, 73.5, -8, 50, 0.34, -0.28, 0.9, 4.0, 10, 0.8, 0.22, 0.66, 17, 0),
    (118, -29, 84.5, -3.2, 46, 0.32, -0.1, 0.94, 3.7, 9, 0.3, 0.19, 0.63, 19, 0),
    (136, 5, 87, 2.5, 45.2, 0.31, 0, 0.95, 3.4, 8.5, 0, 0.17, 0.62, 21, 0),
    (130.5, 24.5, 85.5, 7.6, 45.8, 0.32, 0.1, 0.94, 3.7, 9, 0.3, 0.18, 0.63, 20, 0),
    (111, 37.5, 75.5, 12.4, 49.5, 0.34, 0.28, 0.9, 4.0, 10, 0.6, 0.21, 0.66, 17, 0),
    (86, 44, 53.5, 15.4, 59.2, 0.36, 0.44, 0.83, 4.2, 11, 1.2, 0.24, 0.68, 17, 0),
    (60, 45, 28, 17.8, 70.6, 0.36, 0.52, 0.78, 4.4, 12, 2.2, 0.24, 0.68, 17, 0),
    (32, 40, 2, 20, 82, 0.32, 0.62, 0.72, 4.2, 13, 4, 0.22, 0.68, 17, 0),
    (4, 32.5, -22.5, 23.8, 91.5, 0.2, 0.77, 0.6, 4.0, 14, 6, 0.17, 0.66, 17, 0),
    (-27, 28.5, -51, 32.5, 75.5, 0.05, 0.95, 0.3, 4.0, 15, 7.5, 0.1, 0.6, 14, 0),
    (-64, 29.5, -79, 32.6, 66.8, 0, 1, 0.3, 4.2, 15, 7, 0.07, 0.56, 12, -1.0),
    (-99, 31, -103, 27.8, 73, -0.12, 1, 0.32, 4.0, 15, 5, 0.08, 0.54, 14, -1.2),
    (-122, 22.5, -118.5, 16.5, 88.5, -0.72, 0.7, 0.4, 3.6, 17, 3.8, 0.08, 0.55, 17, -1.5),
]

# Känga: samma läst, högre skaft och snörning som följer vristen upp.
KANGA = [
    (-136, 0, -128, 0, 158, -1, 0, .02, 6, 20, 5, .06, .34, 34, 3.0),
    (-122, -23.5, -120, -19.5, 157, -.72, -.7, .05, 6, 19, 5, .06, .34, 33, 2.6),
    (-98, -33, -101, -33.5, 155.5, -.2, -1, .05, 5.6, 18, 7, .05, .36, 32, 1.8),
    (-66, -35, -76, -38, 154, 0, -1, .05, 5.6, 18, 7.5, .05, .38, 32, 1.0),
    (-40, -36, -52, -34.5, 153.5, .3, -.95, .08, 5.8, 17, 7.5, .06, .40, 32, 0),
    (-20, -37, -35, -25, 154, .65, -.74, .12, 6, 17, 7, .14, .44, 32, 0),
    (-3, -38.6, -26, -16.8, 150, .78, -.56, .28, 6, 16, 6.5, .20, .50, 30, 0),
    (14, -41, -17, -14.8, 133, .74, -.5, .45, 5.8, 15.5, 5.5, .22, .57, 26, 0),
    (31, -44, -3, -13.8, 115, .64, -.48, .6, 5.6, 15, 4.5, .23, .64, 22, 0),
    (50, -46.6, 17, -12.8, 98.5, .52, -.45, .72, 5.2, 14.5, 3.5, .22, .72, 19, 0),
    (71, -47, 40, -11, 84.5, .42, -.38, .82, 5.0, 14, 2.5, .20, .80, 18, 0),
    (95, -42, 57, -7.6, 76, .34, -.25, .90, 4.8, 13.5, 2.0, .17, .86, 21, 0),
    (118, -29, 64.5, -3, 73, .31, -.1, .945, 4.6, 13, 1.5, .14, .90, 26, 0),
    (136, 5, 66.5, 2.5, 72.2, .30, 0, .95, 4.5, 13, 1.0, .12, .915, 29, 0),
    (130.5, 24.5, 64.5, 8, 73, .31, .1, .945, 4.6, 13, 1.0, .13, .91, 27, 0),
    (112, 37, 57, 12.4, 76.2, .34, .25, .90, 4.8, 13.5, 1.5, .16, .87, 21, 0),
    (88, 43.8, 40, 15.6, 84.7, .42, .38, .82, 5.0, 14, 2.0, .20, .81, 18, 0),
    (64, 45, 17, 17, 98.7, .52, .45, .72, 5.0, 14.5, 3.0, .22, .73, 19, 0),
    (40, 41.8, -3, 18, 115.2, .64, .48, .6, 4.6, 15, 4.5, .22, .65, 22, 0),
    (18, 36, -17, 18.8, 133.2, .74, .5, .45, 4.2, 15.5, 7, .20, .57, 26, 0),
    (-3, 31.3, -26, 20.5, 150.2, .78, .56, .28, 4.2, 16, 9, .16, .50, 30, 0),
    (-22, 28.8, -35, 27.5, 154.5, .65, .74, .12, 4.4, 17, 10, .12, .44, 32, 0),
    (-42, 28.5, -52, 35, 154.5, .3, .95, .08, 4.8, 17, 10, .06, .40, 32, 0),
    (-67, 29.6, -76, 38, 155, 0, 1, .05, 5.0, 18, 9, .05, .38, 32, 1.0),
    (-99, 31, -101, 33.5, 156, -.2, 1, .05, 5.6, 18, 7, .05, .36, 32, 1.8),
    (-122, 22.5, -120, 19.5, 157, -.72, .7, .05, 6, 19, 5, .06, .34, 33, 2.6),
]

# Ballerina: smal, låg, oval öppning och mandelrund tå.
BALLERINA = [
    (-134, 0, -132, 0, 64, -1, 0, .1, 4.5, 14, 4, .15, .55, 13, 2.6),
    (-120, -21, -122, -17, 60.5, -.72, -.7, .1, 4.5, 14, 4.5, .15, .55, 12, 2.2),
    (-97, -29.5, -101, -28.5, 53, -.15, -1, .15, 4.5, 13, 5, .12, .56, 10, 1.4),
    (-62, -31, -67, -33.5, 46, 0, -1, .2, 4.6, 12, 6, .10, .58, 9, .8),
    (-25, -32, -30, -35.5, 43, .03, -.95, .3, 4.8, 12, 7, .08, .60, 9, .4),
    (6, -34.5, 3, -36.5, 42.8, .08, -.86, .5, 5.0, 12, 6.5, .08, .62, 9, 0),
    (31, -38, 28, -35.5, 43.6, .14, -.7, .7, 5.2, 12, 6, .10, .66, 9, 0),
    (55, -41, 50, -30.5, 45, .2, -.5, .84, 5.0, 11.5, 5, .13, .72, 10, 0),
    (79, -39.5, 65, -21.5, 46, .22, -.3, .92, 4.6, 11, 4, .19, .74, 12, 0),
    (103, -30.5, 74, -10, 46.5, .22, -.12, .965, 4.2, 10.5, 2.5, .24, .74, 16, 0),
    (122, -16, 77, -1.5, 46.6, .22, -.03, .97, 3.8, 10, 1.5, .27, .71, 19, 0),
    (135.5, 6, 78, 4.5, 46.6, .22, .0, .97, 3.6, 10, 1.0, .28, .70, 22, 0),
    (127, 22, 76.5, 11, 46.6, .22, .05, .97, 3.8, 10, 1.0, .27, .71, 20, 0),
    (107, 33, 71, 19.5, 46.4, .22, .16, .96, 4.2, 10.5, 2.0, .24, .74, 15, 0),
    (82, 38.5, 59, 28.5, 45.8, .22, .34, .91, 4.6, 11, 3.5, .19, .74, 12, 0),
    (57, 38.8, 41, 33.5, 45, .18, .55, .82, 4.8, 11.5, 5, .13, .72, 10, 0),
    (30, 34.8, 20, 34.5, 44.2, .12, .74, .66, 4.8, 12, 7, .08, .66, 9, 0),
    (3, 29, -4, 33, 44, .06, .88, .47, 4.8, 12, 9, .06, .62, 9, 0),
    (-28, 26, -32, 31.5, 45, .03, .96, .28, 4.6, 12, 9, .06, .60, 9, .4),
    (-64, 27, -67, 31.5, 48.5, 0, 1, .2, 4.6, 12, 7, .10, .58, 9, .8),
    (-98, 28, -101, 28, 55, -.15, 1, .15, 4.5, 13, 5, .12, .56, 10, 1.4),
    (-120, 20.5, -122, 16.8, 61.5, -.72, .7, .1, 4.5, 14, 4.5, .15, .55, 12, 2.2),
]


class Yta:
    """Slät grundyta P(u,w), utan sömmar och veck."""

    def __init__(self, tabell, z0, nu=1440, nw=200):
        T = np.array(tabell, float)
        F = T[:, 0:2]
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([F, F[:1]]), axis=0), axis=1))]
        for _ in range(3):  # båglängdsparametrisering av sulkanten
            sp = CubicSpline(s, np.vstack([F, F[:1]]), bc_type='periodic')
            t = np.linspace(0, s[-1], 6000)
            L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(sp(t), axis=0), axis=1))]
            s = np.interp(s, t, L)
        self.omkrets = s[-1]
        self.uk = s[:-1] / s[-1]
        self.z0 = z0
        k = s / s[-1]
        per = lambda V: CubicSpline(k, np.vstack([V, V[:1]]), bc_type='periodic')
        self.sulkant = per(F)
        self.kant = per(T[:, 2:5])
        kn = per(T[:, 5:8])
        ks = per(T[:, 8:15])
        self.nyckel = T
        u = np.linspace(0, 1, nu + 1)
        f = self.sulkant(u)
        d = norm(self.sulkant(u, 1))
        ut = np.stack([d[:, 1], -d[:, 0]], -1)
        c = self.kant(u)
        n = norm(kn(u))
        k1, h1, k2, m2, n2, L3, q3 = ks(u).T
        R0 = np.c_[f, np.full(len(u), z0)]
        R1 = np.c_[f + ut * k1[:, None], z0 + h1]
        a = f + ut * k2[:, None]
        R2 = np.c_[a + (c[:, :2] - a) * m2[:, None], z0 + (c[:, 2] - z0) * n2]
        dd = c - R2
        t1 = norm(dd - (dd * n).sum(1, keepdims=True) * n)
        R3 = c - t1 * L3[:, None] - n * q3[:, None]
        ctrl = np.stack([R0, R1, R2, R3, c], 0)
        kn_ = np.r_[0, 0, 0, 0, .5, 1, 1, 1, 1]
        v = np.linspace(0, 1, 401)
        G = np.einsum('vk,kuc->uvc', BSpline.design_matrix(np.clip(v, 0, 1 - 1e-9), kn_, 3).toarray(), ctrl)
        # jämn fördelning i verklig längd
        seg = np.linalg.norm(np.diff(G, axis=1), axis=2)
        Lk = np.concatenate([np.zeros((len(u), 1)), np.cumsum(seg, 1)], 1)
        self.wl = Lk[:, -1]
        w = np.linspace(0, 1, nw + 1)
        H = np.empty((len(u), nw + 1, 3))
        for i in range(len(u)):
            for c_ in range(3):
                H[i, :, c_] = np.interp(w * Lk[i, -1], Lk[i], G[i, :, c_])
        p = 8
        self.u_, self.w_ = np.r_[u[-1 - p:-1] - 1, u, u[1:1 + p] + 1], w
        Hp = np.concatenate([H[-1 - p:-1], H, H[1:1 + p]], 0)
        self.sp = [RectBivariateSpline(self.u_, self.w_, Hp[..., j], kx=3, ky=3) for j in range(3)]
        ku = np.linspace(0, 1, 4000, endpoint=False)
        self.kantpkt = self.P(ku, np.ones_like(ku))
        self.kant_u = ku
        self.kanttrad = cKDTree(self.kantpkt)

    def P(self, u, w, du=0, dw=0):
        u = np.asarray(u, float) % 1.0
        w = np.broadcast_to(np.asarray(w, float), u.shape)
        return np.stack([s.ev(u, np.clip(w, 0, 1), dx=du, dy=dw) for s in self.sp], -1)

    def N(self, u, w):
        return norm(np.cross(self.P(u, w, 1, 0), self.P(u, w, 0, 1)))

    def kantavst(self, P):
        return self.kanttrad.query(P, workers=3)[0]

    def u_vid_kantx(self, x, sida):
        """u där skaftkanten har givet x på en sida (-1 utsida, +1 insida), framför hälen."""
        m = (self.kant_u < .5) if sida < 0 else (self.kant_u > .5)
        i = np.argmin(np.where(m, np.abs(self.kantpkt[:, 0] - x), 1e9))
        return self.kant_u[i]
