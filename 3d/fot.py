"""Kardua 3D: stiliserad anatomisk högerfot (ben + hudkontur) som sitter i skon.

Varje ben är ett avståndsfält av kapslar och ellipsoider som smälts ihop och blir ett nät.
Mått i mm i skons koordinater; z räknas från innersulans ovansida. Lateralt (utsidan) = -y.
"""
import os
import tempfile
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from skimage.measure import marching_cubes
from form import steg
import sko as S


class Falt:
    """Mjuk union av former."""
    def __init__(self, k=4.):
        self.k, self.f, self.lo, self.hi = k, [], np.full(3, 1e9), np.full(3, -1e9)
        self.topp, self.marg = None, None      # plant snitt på höjden topp, med märghåla (x, y, radie, djup)

    def _ruta(self, a, r):
        a = np.atleast_2d(a)
        self.lo = np.minimum(self.lo, (a - r).min(0))
        self.hi = np.maximum(self.hi, (a + r).max(0))

    def kapsel(self, a, b, r, platt=(1, 1), k=None):
        """r = radier jämnt fördelade a->b. platt = skala i (y, z)."""
        a, b, r = np.array(a, float), np.array(b, float), np.array(r, float)
        sk = np.array([1, platt[0], platt[1]])
        self._ruta([a, b], r.max() * max(platt) + 1)
        d = b - a

        def f(P):
            h = np.clip(((P - a) @ d) / (d @ d), 0, 1)
            q = (P - a - h[..., None] * d) / sk
            return np.linalg.norm(q, axis=-1) - np.interp(h, np.linspace(0, 1, len(r)), r)
        self.f.append((f, k))
        return self

    def ellips(self, c, r, vrid=(0, 0, 0), k=None, kub=2.):
        c, r = np.array(c, float), np.array(r, float)
        R = Rotation.from_euler('xyz', vrid, degrees=True).as_matrix()
        self._ruta(c, r.max() + 1)

        def f(P):
            q = np.abs((P - c) @ R) / r
            return ((q ** kub).sum(-1) ** (1 / kub) - 1) * r.min()
        self.f.append((f, k))
        return self

    def __call__(self, P):
        d = None
        for f, k in self.f:
            e = f(P)
            if d is None:
                d = e
            else:
                k = k or self.k
                h = np.clip(.5 + .5 * (e - d) / k, 0, 1)
                d = e + (d - e) * h - k * h * (1 - h)
        if self.topp:
            d = np.maximum(d, P[..., 2] - self.topp)
        if self.marg:
            x, y, r, djup = self.marg
            q = np.stack([P[..., 0] - x, P[..., 1] - y, np.minimum(P[..., 2] - self.topp + djup, 0)], -1)
            d = np.maximum(d, r - np.linalg.norm(q, axis=-1))
        return d

    def kapa(self, topp, marg=None):
        self.topp, self.marg = topp, marg
        return self

    def nat(self, res, brus=0.):
        lo, hi = self.lo - 5, self.hi + 5
        n = np.ceil((hi - lo) / res).astype(int) + 1
        ax = [lo[i] + res * np.arange(n[i]) for i in range(3)]
        d = np.empty(n)
        for i, x in enumerate(ax[0]):
            P = np.stack(np.meshgrid([x], ax[1], ax[2], indexing='ij'), -1)[0]
            d[i] = self(P) + (brus * S.brus(P, 9, 5, 2) if brus else 0)
        V, F, N, _ = marching_cubes(d, 0., spacing=(res,) * 3, gradient_direction='ascent')
        V = V + lo
        # utåtriktade ytor: positiv volym
        a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
        if (np.cross(a, b) * c).sum() < 0:
            F = F[:, ::-1]
        return V, F


def ben(typ='sneaker', topp=330.):
    B = {}
    B['skenben'] = (Falt(7).kapsel((-67, 6, 92), (-70, 9, topp), [17.5, 13.5, 11.6, 11.2, 11.4, 11.8, 12.2], (1.05, 1))
                    .ellips((-66, 4, 89), (19, 18, 8.5)).kapsel((-64, 21, 94), (-64, 22.5, 74), [7.5, 6.8, 5.4], k=6)).kapa(topp - 8, (-70, 9, 6.6, 45))
    B['vadben'] = (Falt(5).kapsel((-75, -17, 100), (-78, -17, topp), [6.8, 5.6, 5.4, 5.4, 5.6])
                   .kapsel((-74, -19, 96), (-73, -21.5, 64), [6.8, 8.6, 5.2], (.8, 1))).kapa(topp - 8, (-78, -17, 2.4, 40))
    B['sprangben'] = (Falt(7).ellips((-67, 2, 66), (20, 15.5, 13), (0, -8, 0), kub=2.4).ellips((-40, 9, 54), (10.5, 13, 11.5))
                      .kapsel((-60, 4, 60), (-42, 8.5, 54), [11, 9.5, 10]).ellips((-82, 1, 57), (9, 11, 8)))
    B['halben'] = (Falt(9).ellips((-111, -1, 28), (15.5, 13, 21), (0, 14, 0), kub=2.3)
                   .kapsel((-104, -3, 30), (-58, -9, 38), [14.5, 12.5, 12.5], (.92, 1.12))
                   .ellips((-49, -12, 33), (9, 12, 11)).ellips((-70, 11, 46), (11, 7, 4.5), (0, 0, 10), k=6).ellips((-116, -2, 16), (9, 11, 8)))
    B['batben'] = Falt(5).ellips((-25.5, 9, 48), (7.2, 16.5, 12.5), (18, 6, -8), kub=2.5).ellips((-25, 23.5, 40), (6.5, 6.5, 6.5))
    B['tarningsben'] = Falt(5).ellips((-27, -17.5, 29), (15.5, 12.5, 11.5), (12, 8, 6), kub=3.).ellips((-24, -22, 20), (9, 6, 4))
    B['kilben1'] = Falt(4).ellips((-6.5, 17.5, 37), (11.5, 7.6, 14.5), (-14, 10, -4), kub=3.)
    B['kilben2'] = Falt(4).ellips((-9.5, 6.5, 46), (8.3, 7.2, 10.5), (0, 10, -2), kub=3.)
    B['kilben3'] = Falt(4).ellips((-10, -5, 42), (10.8, 7.0, 11.5), (12, 9, 2), kub=3.)
    # mellanfotsben: bas, huvud, radier för bas, skaft och huvud
    mt = [((7, 15.5, 33), (57, 24.5, 13.5), 11.0, 6.0, 9.8), ((2, 5.5, 41), (68, 9, 13), 7.6, 4.0, 6.9), ((3, -4.5, 38), (62, -4.5, 12.5), 7.4, 3.8, 6.7),
          ((-7, -13.5, 31), (53, -17.5, 12), 7.2, 3.8, 6.5), ((-13, -25, 24), (41, -31, 11.5), 7.4, 4.1, 6.6)]
    for i, (a, b, rb, rs, rh) in enumerate(mt):
        a, b = np.array(a, float), np.array(b, float)
        m = a + (b - a) * .5 + np.array([0, 0, 2.6])
        f = Falt(4).kapsel(a, m, [rb, rb * .72, rs * 1.08, rs], (.9, 1.15)).kapsel(m, b, [rs, rs, rs * 1.15, rh * .9], (1, 1))
        f.ellips(b + (1.5, 0, .3), (rh * 1.02, rh * .95, rh * 1.02), k=5)
        f.ellips(b + (-2, rh * .45, -rh * .55), (rh * .55, rh * .4, rh * .45), k=4).ellips(b + (-2, -rh * .45, -rh * .55), (rh * .55, rh * .4, rh * .45), k=4)
        if i == 4:
            f.kapsel(a, (-27, -33, 17), [6.5, 5.2, 3.6], k=5)
        B[f'mellanfotsben{i + 1}'] = f
    B['sesamben'] = Falt(1).ellips((57, 18.5, 4.3), (5.6, 3.8, 2.7)).ellips((57, 30, 4.3), (5.6, 3.8, 2.7))
    ta = [[(68, 25.2, 13.5), (96, 23.4, 13.4), (121, 20.4, 9.5)],
          [(76.5, 9.5, 14), (101, 10, 18), (112.5, 10.4, 13), (123.5, 10.8, 7.5)],
          [(70.5, -4.8, 14), (93.5, -4, 18), (104, -3.2, 13), (114, -2.6, 7.5)],
          [(61, -18, 13.5), (81.5, -16.8, 17), (91, -15.6, 12.5), (100, -14.4, 7.3)],
          [(49, -31.8, 13), (66, -29.6, 15.5), (74, -28, 11.5), (82, -26.2, 7)]]
    for i, L in enumerate(ta):
        L = np.array(L, float)
        for j in range(len(L) - 1):
            a, b = L[j], L[j + 1]
            d = (b - a) / np.linalg.norm(b - a)
            stor, sist = i == 0, j == len(L) - 2
            if stor:
                r = [6.6, 5.0, 4.0, 4.6] if sist else [7.8, 6.0, 5.4, 6.5]
            elif j == 0:
                r = [4.9, 3.3, 2.9, 3.9]
            elif sist:
                r = [3.1, 2.1, 1.8, 2.5]
            else:
                r = [3.4, 2.5, 3.1]
            a2, b2 = a + d * (r[0] * .9 + .4), b - d * (r[-1] * (1 if sist else .9) + (0 if sist else .4))
            if i == 4:
                r = [x * .92 for x in r]
            B[f'tafalang{i + 1}{"abc"[j]}'] = Falt(2.5).kapsel(a2, b2, r, (1.35 if stor else 1.15, .74 if sist else .95))
    if typ == 'ballerina':
        for f in B.values():
            smal(f)
    return B


def smal(f, s=.90):
    """Smalare fot i ballerinan: fältet läses i utbredda koordinater."""
    f.f = [((lambda g: lambda P: g(np.stack([P[..., 0], (P[..., 1] - 2) / s + 2, P[..., 2]], -1)))(g), k) for g, k in f.f]


def hudfalt(typ='sneaker', topp=330.):
    f = Falt(14)
    f.kapsel((-70, 0, 88), (-74, 0, topp + 30), [31, 32, 35, 40, 44], (.86, 1)).kapa(topp - 8)
    f.ellips((-103, -1, 32), (28, 27, 33), k=22)
    f.kapsel((-110, -1, 26), (-30, -4, 32), [23, 26, 29], (1.1, .95), k=22)
    f.ellips((-98, 0, 70), (20, 17, 40), k=20)
    f.kapsel((-52, 2, 62), (10, 8, 40), [30, 27, 22], (1.02, .95), k=26)
    f.kapsel((0, -6, 28), (52, -4, 17), [27, 22], (1.38, .78), k=20)
    f.kapsel((20, 8, 34), (62, 14, 20), [19, 15], (1.3, .85), k=18)
    for a, m, b, r in (((60, 24, 15), (96, 23.4, 13.8), (119, 20.6, 11.5), (15, 11.5, 10.5)), ((68, 9.5, 15), (101, 10, 16), (121.5, 10.8, 10), (11.5, 8.6, 7.8)),
                       ((62, -5, 15), (93.5, -4, 15.8), (112, -2.7, 9.8), (11.5, 8.3, 7.5)), ((54, -18, 14.5), (81.5, -16.8, 15), (98, -14.6, 9.5), (11.2, 8, 7.2)),
                       ((42, -30.5, 14), (66, -29.6, 13.5), (80, -26.6, 9), (11, 8, 7))):
        f.kapsel(a, m, r[:2], (.92, .95), k=5).kapsel(m, b, r[1:], (.92, .95), k=3)
    if typ == 'ballerina':
        smal(f, .92)
    return f


def sank_tar(P):
    """Tåboxen är låg: höjden pressas ihop mjukt framåt, som när foten ligger i skon."""
    t = steg(60, 118, P[:, 0])
    P = P.copy()
    P[:, 2] *= 1 - .20 * t
    return P


def in_i_skon(o, V, marg=1.2):
    """Trycker in punkter så att de ryms innanför fodret (under skaftkanten)."""
    Y = o.y
    U, W = np.meshgrid(np.arange(500) / 500, np.linspace(0, 1, 90), indexing='ij')
    P, N = Y.P(U, W).reshape(-1, 3), Y.N(U, W).reshape(-1, 3)
    dj = S.foderdjup(o, P, Y.kantavst(P)) + marg
    t = cKDTree(P)
    V, flytt = V.copy(), 0.
    for _ in range(3):
        d, i = t.query(V, workers=3)
        s = ((V - P[i]) * N[i]).sum(1)
        m = (np.linalg.norm(V - P[i], axis=1) < 26) & (s > -dj[i]) & (W.ravel()[i] < .985)
        x = s[m] + dj[i[m]]
        flytt = max(flytt, x.max() if len(x) else 0)
        V[m] -= N[i[m]] * x[:, None]
    return V, flytt


def bygg(o, material_ben, material_hud, niva='hog', topp=330., hud=True, prat=False):
    """Ben (ett objekt per ben) + 'hud' i skon o (sko.Ovandel)."""
    z0 = o.m['innersula'] + (.6 if o.typ == 'ballerina' else 1.0)
    res = {'hog': 1.0, 'glb': 2.0, 'lag': 2.6}[niva]
    ut = {}

    def pa_plats(V, marg):
        V = sank_tar(V)
        V[:, 2] += z0
        V, flytt = in_i_skon(o, V, marg)
        V[:, 2] += S.lyft(V[:, 0], o.typ)
        return V, flytt
    for namn, f in ben(o.typ, topp).items():
        sma = namn.startswith(('taf', 'ses', 'mell'))
        r = res if not sma else {'hog': .7, 'glb': 1.1, 'lag': 1.9}[niva]
        V, F = f.nat(r, .22 if niva == 'hog' else 0)
        V, flytt = pa_plats(V, 2.5)
        if prat and flytt > 1:
            print(f'  {namn}: intryckt som mest {flytt:.1f} mm')
        ut[namn] = S.nat(namn, V, F, [material_ben], uv=V[:, [0, 2]] / 100)
    if hud:
        V, F = hudfalt(o.typ, topp).nat({'hog': 1.6, 'glb': 3.2, 'lag': 4.0}[niva])
        V[:, 2] = np.maximum(V[:, 2], .3)
        V0 = sank_tar(V) + [0, 0, z0]
        V, flytt = pa_plats(V, .8)
        V0[:, 2] += S.lyft(V0[:, 0], o.typ)
        d, i = V - V0, cKDTree(V0).query(V0, k=24, workers=3)[1]
        for _ in range(3):                              # jämna ut intryckningen så att huden inte får bucklor
            d = d[i].mean(1)
        V = V0 + d
        if prat:
            print(f'  hud: intryckt som mest {flytt:.1f} mm')
        ut['hud'] = S.nat('hud', V, F, [material_hud], uv=V[:, [0, 2]] / 100)
    return ut


def exportera(topp=262.):
    """fot.glb (sneaker), fot-kanga.glb och fot-ballerina.glb: samma nollpunkt som skorna de hör till."""
    import bpy
    import glb
    spec = {'ben': dict(farg=[.80, .74, .62], grov=.55), 'hud': dict(farg=[.80, .52, .40], grov=.6, alfa=.32, dubbel=True)}
    for handle, namn in (('omvag', 'fot'), ('backe', 'fot-kanga'), ('torg', 'fot-ballerina')):
        glb.tom()
        o = S.Ovandel(dict(S.SKOR[handle]))
        ut = bygg(o, bpy.data.materials.new('ben'), bpy.data.materials.new('hud'), 'glb', topp, prat=True)
        for ob in ut.values():
            p = glb.punkter(ob.data) + [o.m['noll'] / 1000, 0, 0]
            ob.data.vertices.foreach_set('co', p.astype(np.float32).ravel())
            ob.data.update()
        fil = os.path.join(glb.MAL, namn + '.glb')
        with tempfile.TemporaryDirectory(prefix='kardua-') as mapp:
            glb.exportera(spec, mapp, fil)
        print(f'{namn}.glb {os.path.getsize(fil) / 1e6:.2f} MB, {len(ut)} noder', flush=True)
