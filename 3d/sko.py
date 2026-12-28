"""Kardua 3D: parametrisk skogenerator.

bygg('omvag') ger separata objekt: ovandel, foder, plos, snoren, hal, innersula, yttersula.
Allt modelleras i millimeter (se form.py) och läggs i Blender i meter: x = längd, z = upp.
"""
import numpy as np
import bpy
from scipy.interpolate import RBFInterpolator, PchipInterpolator, CubicSpline
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
from skimage.measure import find_contours

import form
from form import Yta, norm, steg, gauss, brus

DELAR = ['ovandel', 'foder', 'plos', 'snoren', 'hal', 'innersula', 'yttersula']

# Färger som sRGB-hex, satta efter fotot av varje sko. 'trad' = sömtråd.
SKOR = {
    'omvag':   dict(typ='sneaker', lader='#803D22', sula='#E9E2D3', snore='#2342E0', trad='#A8683F', sultrad='#D3CBBB', foder='#A5683E', innersula='#A8703F', metall='emalj', emalj='#2440C4'),
    'kvarter': dict(typ='sneaker', lader='#D8D7D3', sula='#E9E2D3', snore='#2342E0', trad='#DEDCD5', sultrad='#D3CBBB', foder='#DCD3C4', innersula='#D9CDB9', metall='emalj', emalj='#2440C4'),
    'sent':    dict(typ='sneaker', lader='#1D1D1F', sula='#E9E2D3', snore='#2342E0', trad='#5A5A5E', sultrad='#D3CBBB', foder='#2C2B2C', innersula='#343231', metall='emalj', emalj='#2440C4'),
    'kaj':     dict(typ='sneaker', lader='#121A38', sula='#E9E2D3', snore='#2342E0', trad='#5A688E', sultrad='#D3CBBB', foder='#A8805A', innersula='#B0885E', metall='emalj', emalj='#2440C4'),
    'backe':   dict(typ='kanga', lader='#42251B', sula='#18181A', rand='#4E3022', snitt='#553925', snore='#46332B', trad='#6B4733', sultrad='#7E5C43', foder='#4C3225', innersula='#664633', metall='massing'),
    'trapp':   dict(typ='kanga', lader='#80461F', sula='#18181A', rand='#5E3B24', snitt='#83593A', snore='#3F2618', trad='#B07A4E', sultrad='#C39A6C', foder='#A27B55', innersula='#BB9266', metall='massing'),
    'torg':    dict(typ='ballerina', lader='#693039', sula='#7A5438', band='#642733', snore=None, trad='#8A3444', foder='#A78763', innersula='#AD8C66', metall=None),
    'vals':    dict(typ='ballerina', lader='#1C1B1D', sula='#664631', band='#1F1E20', snore=None, trad='#2E2D30', foder='#A78763', innersula='#AD8C66', metall=None),
}

UPPLOSNING = {  # punkter runt om / höjdled
    'hog':  dict(nu=2400, nw=380, sula=2400, sulp=.55, foder=(600, 70), plos=(260, 110), snore=(150, 24), hal=(48, 20), som='hog'),
    'film': dict(nu=1300, nw=210, sula=1300, sulp=.9, foder=(360, 44), plos=(140, 64), snore=(90, 16), hal=(32, 14), som='hog'),
    'glb':  dict(nu=1500, nw=240, sula=760, sulp=0, foder=(190, 24), plos=(84, 44), snore=(44, 12), hal=(28, 14), som='glb'),
    'lag':  dict(nu=200, nw=30, sula=190, sulp=0, foder=(110, 12), plos=(34, 18), snore=(20, 8), hal=(14, 9), som='lag'),
}


def sankt_ta(tab, d, x0):
    """Lägre, slankare tåbox: skuldran sänks och dras in framför x0."""
    ut = []
    for r in tab:
        k = float(steg(x0, 122, r[0]))
        ut.append((*r[:11], r[11] + .07 * k, r[12] - d * k, *r[13:]))
    return ut


def matt(typ):
    """Grundmått i mm. noll = avståndet från modellens mitt till hälens bakkant (origo i GLB-filerna)."""
    if typ == 'sneaker':
        return dict(tab=form.LAGSKO, z0=11., innersula=14., plats=7, noll=141.67)
    if typ == 'kanga':
        return dict(tab=sankt_ta(form.KANGA, .10, 66), z0=22., innersula=26.0, plats=7, noll=143.06)
    return dict(tab=sankt_ta(form.BALLERINA, .13, 75), z0=4.5, innersula=7.5, plats=0, noll=137.25)


def lyft(x, typ):
    """Tåspring (alla) och klack (ballerina). Läggs på allt sist, även foten."""
    x = np.asarray(x, float)
    s, x0, l = {'sneaker': (14.5, 40, 100), 'kanga': (8.0, 48, 92), 'ballerina': (5.0, 48, 92)}[typ]
    z = s * np.clip((x - x0) / l, 0, 1.3) ** 2
    if typ == 'ballerina':
        z = z + 6.0 * (1 - steg(-85, 25, x))
    return z


# ---------------------------------------------------------------------------
# Blenderhjälp
# ---------------------------------------------------------------------------
def nat(namn, V, F, mats=(), mi=None, uv=None, attr=None):
    """V i mm. F: (n,k) eller lista av sådana arrayer."""
    me = bpy.data.meshes.new(namn)
    Fs = [np.asarray(f, np.int32) for f in (F if isinstance(F, list) else [F]) if len(f)]
    V = np.asarray(V, float) * 1e-3
    me.vertices.add(len(V))
    me.vertices.foreach_set('co', V.astype(np.float32).ravel())
    loops = np.concatenate([f.ravel() for f in Fs])
    tot = np.concatenate([np.full(len(f), f.shape[1], np.int32) for f in Fs])
    start = np.r_[0, np.cumsum(tot)[:-1]].astype(np.int32)
    me.loops.add(len(loops))
    me.loops.foreach_set('vertex_index', loops)
    me.polygons.add(len(tot))
    me.polygons.foreach_set('loop_start', start)
    for m in mats:
        me.materials.append(m)
    if mi is not None:
        me.polygons.foreach_set('material_index', np.asarray(mi, np.int32))
    if uv is not None:
        l = me.uv_layers.new(name='UVMap')
        l.data.foreach_set('uv', np.asarray(uv, np.float32)[loops].ravel())
    if attr is not None:
        a = me.attributes.new('skugga', 'FLOAT', 'POINT')
        a.data.foreach_set('value', np.asarray(attr, np.float32).ravel())
    me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    ob = bpy.data.objects.new(namn, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def rutnat(nu, nv, slut_u=True, slut_v=False, vand=False):
    """Fyrkanter för ett rutnät lagrat som [u, v]."""
    I, J = np.meshgrid(np.arange(nu if slut_u else nu - 1), np.arange(nv if slut_v else nv - 1), indexing='ij')
    a = I * nv + J
    b = ((I + 1) % nu) * nv + J
    c = ((I + 1) % nu) * nv + (J + 1) % nv
    d = I * nv + (J + 1) % nv
    q = np.stack([a, b, c, d], -1).reshape(-1, 4)
    return q[:, ::-1] if vand else q


class Hop:
    """Samlar delnät till ett objekt."""

    def __init__(self):
        self.V, self.F, self.M, self.U, self.A, self.n = [], [], [], [], [], 0

    def lagg(self, V, F, mat=0, uv=None, attr=None):
        V = np.asarray(V, float).reshape(-1, 3)
        F = np.asarray(F)
        self.V.append(V)
        self.F.append(F + self.n)
        self.M.append(np.full(len(F), mat))
        self.U.append(np.zeros((len(V), 2)) if uv is None else np.asarray(uv, float).reshape(-1, 2))
        self.A.append(np.zeros(len(V)) if attr is None else np.asarray(attr, float).ravel())
        self.n += len(V)

    def objekt(self, namn, mats, typ):
        V = np.concatenate(self.V)
        if typ:
            V[:, 2] += lyft(V[:, 0], typ)
        Fs, mi = [], []
        for k in (4, 3):
            f = [f for f in self.F if f.shape[1] == k]
            if f:
                Fs.append(np.concatenate(f))
                mi.append(np.concatenate([m for f, m in zip(self.F, self.M) if f.shape[1] == k]))
        return nat(namn, V, Fs, mats, np.concatenate(mi), np.concatenate(self.U), np.concatenate(self.A))


# ---------------------------------------------------------------------------
# Paneler, sömmar och veck som höjdfält ovanpå grundytan
# ---------------------------------------------------------------------------
def kantprofil(sd, T, r=0.75):
    """Vikt läderkant: brant fot, rundad ovansida."""
    t = np.clip(sd / r, 0, 1)
    return T * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))


def mjukmin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


class Ovandel:
    def __init__(self, spec):
        self.spec = spec
        self.typ = spec['typ']
        self.m = matt(self.typ)
        self.y = Yta(self.m['tab'], self.m['z0'])
        k = self.y.kantpkt
        m = (self.y.kant_u > .3) & (self.y.kant_u < .7)
        self.u0 = self.y.kant_u[np.argmax(np.where(m, k[:, 0], -1e9))]
        self.haltrad = None
        if self.m['plats']:
            self.vrist = Vrist(self)
            self._halplatser()

    def falt(self, P, d):
        """Signerade avstånd till panelkanter (positivt = på den övre panelen)."""
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        f = {'topp': d}
        th = np.clip(np.degrees(np.arctan2(np.abs(y - 2.5), z - 25)), 0, 130)
        if self.typ == 'sneaker':
            kurva = lambda a, b, q: PchipInterpolator(a, b)(np.clip(q, a[0], a[-1]))
            # snörpanel: rem längs snörningen som svänger ner till sulan framför bakdelen
            rem = (z - kurva([-60, -37, 16, 49, 70, 100], [87.5, 80.2, 62.5, 48.6, 39.5, 26], x)) * .93 - 60 * steg(-58, -72, x)
            bakkant = x - kurva([0, 19, 30, 36, 41, 60], [82.5, 81, 78, 74, 66, 40], z)
            fram = kurva([0, 19, 31.5, 40, 45.5, 60], [102.5, 101, 96, 89.5, 85, 72], z) - x
            f['rem'], f['fram'] = rem, fram
            f['oglerad'] = mjukmin(-mjukmin(-rem, -bakkant, 5), fram, 2.)
            f['kappa'] = (kurva([0, 11, 22, 37.5, 48, 53, 60], [-57, -61, -66, -77.7, -89, -103, -125], z) - x) * .85
            f['krage'] = (z - kurva([-125, -103, -87.5, -66, -46, -33, -21, 0], [54, 50, 48, 50.7, 59, 66, 74, 90], x)) * .9
            under = kurva([-150, -137, -130, -124, -116, -108, -100, -90], [50.5, 51.2, 53, 56.6, 56, 53, 51.4, 51], x)
            f['flik'] = np.where(x < -80, mjukmin((-94 - (69 - z) * .61 - x) * .86, z - under, 5), -50)
            f['bak'] = np.where((x < -110), mjukmin(6.5 - np.abs(y), under - z + 3, 1), -50)
        elif self.typ == 'kanga':
            f['skaft'] = PchipInterpolator([-5, 0, 6, 14, 22, 30, 40, 52, 65, 80, 92, 105, 130], [57, 57, 60, 69, 76.5, 78, 71, 57, 39, 23, 13, 7, 4])(th) - x
            f['kappa'] = PchipInterpolator([0, 22, 40, 60, 80, 96, 108, 170], [-60, -64, -72, -88, -108, -127, -150, -220])(z) - x
            f['krage'] = 18.5 - d                                     # söm bakom öljetterna och runt skaftets överkant
        else:
            f['baksom'] = np.where(x < -90, -np.abs(y), -50.)
        return f

    TOPPSOM = 2.6
    SOMMAR = {  # fält -> avstånd från kanten där tråden går
        'sneaker': {'oglerad': [1.9, 4.5], 'kappa': [1.7, 5.4], 'krage': [0.], 'flik': [2.0, 4.4], 'bak': [1.6]},
        'kanga': {'skaft': [2.2, 4.8], 'kappa': [2.2, 4.8], 'krage': [0.]},
        'ballerina': {},
    }

    def giltig(self, namn, P, f, i=0):
        """Var söm nr i på en panel får gå (inte där en annan panel ligger över)."""
        g = P[..., 2] > self.m['z0'] + 5
        if self.typ == 'sneaker':
            if namn != 'oglerad':
                g = g & (f['oglerad'] < -1.0)
            elif i:                                      # dubbel söm bara nere i framdelen
                g = g & (f['rem'] < -1)
            if namn in ('kappa', 'krage', 'bak'):
                g = g & (f['flik'] < -1.0)
            if namn == 'krage':
                g = g & (f['kappa'] < 1.7)
            if namn == 'kappa':
                g = g & (f['krage'] < 0)
        elif namn == 'krage':
            g = g & (f['skaft'] > 5.5)
        return g

    def hojd(self, P, d, f, fin=True, hal=True):
        """Förskjutning längs normalen i mm. fin=False: utan skarpa kanter (lågupplöst nät)."""
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        h = 0.16 * brus(P, 55, 3, 2) + 0.05 * brus(P, 14, 5, 2)
        if self.typ == 'sneaker':
            bak = steg(-90, -103, x)                                  # vid hälen mäts från kantens höjd, annars blir det en ås
            d_ = d * (1 - bak) + bak * np.maximum(PchipInterpolator([-140, -122, -118, -110, -103, -90, -80], [91, 90.5, 88, 79.5, 71.5, 66.5, 65])(np.clip(x, -140, -80)) - z, 0)
            b_ = np.maximum(d_ + np.maximum(f['krage'], 0), 1)        # vadderad krage ner till kragsömmen
            q = np.clip(np.maximum(f['krage'], 0) / b_, 0, 1)
            h = h + 2.5 * np.sin(np.pi * q ** .8) ** .8 * steg(3, 13, b_) * steg(1, -5, f['oglerad']) * steg(-5, 8, d_) * (1 - .5 * steg(-104, -118, x))
            h = h - .5 * gauss(f['krage'], -2.5, 3) * steg(1, -5, f['oglerad']) * steg(2, -4, f['flik'])
        T = {'skaft': 1.15, 'kappa': 1.1, 'oglerad': 1.15, 'flik': 1.0, 'bak': .6}
        if self.typ == 'sneaker':
            T.update(kappa=.4)
        for k, t in T.items():
            if k in f and t:
                h = h + (kantprofil(f[k], t) - .22 * gauss(f[k], -.45, .35) if fin else t * steg(-2.5, 2.5, f[k]))
        if fin:
            for k, rader in self.SOMMAR[self.typ].items():
                if k in f:
                    for i, r in enumerate(rader):
                        h = h - .30 * gauss(f[k], r, .55) * self.giltig(k, P, f, i)
            if self.typ != 'ballerina':
                h = h - .34 * gauss(d, self.TOPPSOM, .55) * (f['oglerad' if self.typ == 'sneaker' else 'skaft'] > 1.5)
            if 'baksom' in f:
                h = h - .4 * gauss(f['baksom'], 0, .45) * (d > 4.5)
        # gångveck över framfoten
        th = np.degrees(np.arctan2(np.abs(y - 2.5), z - 24))
        noll = 0 * y
        if self.typ == 'ballerina':
            veck, vid = [(84, .26), (90, .34), (96, .20)], 60
        elif self.typ == 'kanga':
            veck, vid = [(84, .42), (89.5, .36), (96, .24)], 58
        else:
            veck, vid = [(98, .10), (103.5, .08)], 50
        v = 0
        for i, (x0, a) in enumerate(veck):
            linje_ = x0 + 1.6 * brus(np.stack([y, noll + i * 40, noll], -1), 34, 20 + i, 2) - .16 * th * (.7 + .2 * i)
            styrka = .55 + .45 * brus(np.stack([y, noll + 77 * i, noll], -1), 28, 40 + i, 1)
            v = v + a * styrka * (gauss(x, linje_, .95) - .45 * gauss(x, linje_ + 2.6, 1.5) - .35 * gauss(x, linje_ - 2.6, 1.6))
        h = h - v * (1 - steg(vid * .55, vid, th)) * (z > (25 if self.typ == 'ballerina' else 40))
        if 1:  # oregelbundna fina dragveck i sidan där foten böjs
            q = np.stack([(x - .45 * z) / 7.5, y / 30, (z + .3 * x) / 34], -1) * 10
            v1, v2 = brus(q, 16, 71, 2), brus(q, 10, 72, 2)
            m = gauss(x, {'sneaker': 12, 'kanga': 20, 'ballerina': 62}[self.typ], 26) * steg(z0_ := self.m['z0'] + 3, z0_ + 14, z) * (1 - steg(z0_ + 26, z0_ + 50, z))
            m = m * (steg(1, -8, f['oglerad']) if 'oglerad' in f else 1)
            h = h - m * (.20 * gauss(v1, .15, .2) + .07 * gauss(v2, -.1, .16) - .07)
        if self.typ == 'kanga':  # mjuka veck i vristen
            for i, (zv, a) in enumerate([(104, .55), (113, .5), (123, .35)]):
                l = zv + 2.5 * brus(np.stack([x, noll + 50 * i, noll], -1), 40, 60 + i, 2) + .35 * (x + 20)
                h = h - a * gauss(z, l, 2.3) * steg(-85, -45, x) * (1 - steg(-8, 12, x)) * steg(14, 24, d)
        if hal and self.haltrad is not None:   # urtag för öljetterna
            r = self.haltrad.query(P, workers=3)[0]
            h = h - (2.6 * (1 - steg(1.9, 2.3, r)) if fin else 0) - .15 * gauss(r, 4.4, .8)
        return h

    def skugga(self, P, d, f):
        """0..1: var lädret mörknar (sömmar, kanter, ner mot sulan)."""
        s = .55 * gauss(P[..., 2], self.m['z0'] + 4, 7)
        for k in ('skaft', 'kappa', 'oglerad', 'flik', 'bak'):
            if k in f:
                s = s + .75 * gauss(f[k], -.5, .55) + .16 * gauss(f[k], 0, 3.5)
        return np.clip(s + .3 * gauss(d, 0, 2.2), 0, 1)

    def _halplatser(self):
        n, V = self.m['plats'], self.vrist
        self.hal_a = np.linspace(*((13.5, V.topp - 6.5) if self.typ == 'sneaker' else (11.5, V.topp - 11)), n)
        self.hal_uw = []
        for sida in (-1, 1):
            u = V.u_vid(self.hal_a, sida)
            w = 1 - (7.8 if self.typ == 'sneaker' else 8.6) / np.interp(u, np.linspace(0, 1, len(self.y.wl)), self.y.wl)
            self.hal_uw.append((u, w))
        self.haltrad = cKDTree(np.concatenate([self.y.P(u, w) for u, w in self.hal_uw]))

    def pa_ytan(self, u, w, extra=0.0):
        """Punkt och normal på den färdiga ytan (utan hålens gropar)."""
        u, w = np.atleast_1d(u).astype(float), np.atleast_1d(w).astype(float)
        P = self.y.P(u, w)
        d = self.y.kantavst(P)
        h = self.hojd(P, d, self.falt(P, d), hal=False)
        N = self.y.N(u, w)
        return P + N * (h + extra)[:, None], N


class Vrist:
    """Koordinater längs vristen: t = längd från halsen uppåt, y = sidled, h = höjd över ytan."""

    def __init__(self, o):
        Y = o.y
        k, ku = Y.kantpkt, Y.kant_u
        i0 = np.argmin(np.abs(ku - o.u0))

        def gren(riktn):
            p = k[(i0 + riktn * np.arange(1500)) % len(ku)]
            a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
            return a, o.u0 + riktn * np.arange(1500) / len(ku), p
        self.L, self.M = gren(-1), gren(1)
        a, _, p = self.L
        if o.typ == 'sneaker':
            self.topp = a[np.argmax(p[:900, 2])] - 1
        else:
            self.topp = a[np.argmin(np.abs(p[:, 0] + 26.5) + 1e3 * (p[:, 2] < 130))]
        aa = np.linspace(6, self.topp, 80)
        C = .5 * (self._p(self.L, aa) + self._p(self.M, aa))
        wl = np.interp(o.u0, np.linspace(0, 1, len(Y.wl)), Y.wl)
        F = Y.P(np.full(30, o.u0), 1 - np.linspace(44, 0, 30) / wl)
        S = np.vstack([F, C])[:, [0, 2]]
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]
        jm = np.linspace(0, s[-1], 300)
        S = np.stack([gaussian_filter1d(np.interp(jm, s, S[:, j]), 12, mode='nearest') for j in (0, 1)], -1)
        s2 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]
        self.s = s2 - s2[np.argmin(np.abs(S[:, 0] - k[i0, 0]))]
        # fri förlängning för plösen ovanför öppningen
        d = S[-1] - S[-12]
        v = np.arctan2(d[1], d[0])
        ext, q = [], S[-1].copy()
        self.tmax = self.s[-1]
        vrid = np.radians(4 if o.typ == 'sneaker' else -9)
        for i in range(1, 61):
            vi = v - vrid * steg(0, 34, float(i))
            q = q + np.array([np.cos(vi), np.sin(vi)])
            ext.append(q.copy())
        self.s = np.r_[self.s, self.tmax + np.arange(1, 61)]
        self.cs = CubicSpline(self.s, np.vstack([S, ext]))
        # höjdfält h(t,y) från ovandelens yta; överbryggar öppningen
        uu, ww = np.meshgrid(np.linspace(o.u0 - .30, o.u0 + .30, 90), np.linspace(.35, 1, 30), indexing='ij')
        P = Y.P(uu.ravel(), ww.ravel())
        dd = Y.kantavst(P)
        t, h = self.till(P)
        m = (dd < 34) & (np.abs(h) < 30) & (t > -34) & (t < self.tmax - .5) & (np.abs(P[:, 1]) < 42)
        X, H = np.c_[t[m], P[m, 1]], h[m]
        val = np.random.default_rng(1).permutation(len(X))[:750]
        self.rbf = RBFInterpolator(X[val], H[val], smoothing=20.0)

    @staticmethod
    def _p(g, a):
        return np.stack([np.interp(a, g[0], g[2][:, j]) for j in range(3)], -1)

    def u_vid(self, a, sida):
        g = self.L if sida < 0 else self.M
        return np.interp(a, g[0], g[1])

    def ram(self, t):
        d = norm(self.cs(t, 1))
        return self.cs(t), d, np.stack([d[..., 1], -d[..., 0]], -1)   # normal uppåt/framåt

    def till(self, P):
        tt = np.linspace(self.s[0], self.tmax, 1200)
        S, d, n = self.ram(tt)
        i = cKDTree(S).query(P[:, [0, 2]])[1]
        r = P[:, [0, 2]] - S[i]
        return tt[i] + (r * d[i]).sum(1), (r * n[i]).sum(1)

    def yta(self, t, y):
        t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float))
        tk = np.clip(t, self.s[0] + 12, self.tmax - 4)
        return self.rbf(np.c_[tk.ravel(), y.ravel()]).reshape(t.shape)

    def xyz(self, t, y, h):
        S, d, n = self.ram(np.asarray(t, float))
        q = S + n * np.asarray(h)[..., None]
        return np.stack([q[..., 0], np.broadcast_to(y, q.shape[:-1]), q[..., 1]], -1)


# ---------------------------------------------------------------------------
# Stygn och band
# ---------------------------------------------------------------------------
def som_mall(niva):
    """Ett stygn: x längs tråden (-.5...5), y sida, z upp."""
    if niva == 'lag':
        V = np.array([[-.5, 0, -.4], [0, .5, .1], [0, 0, .95], [0, -.5, .1], [.5, 0, -.4]])
        return V, np.array([[0, 2, 1], [0, 3, 2], [4, 1, 2], [4, 2, 3]])
    nx, nr = (5, 4) if niva == 'glb' else (9, 8)
    x = -np.cos(np.linspace(0, np.pi, nx)) * .5
    r = np.clip(1 - (np.abs(x) * 2) ** 5, .12, 1) ** .5 * .5
    upp = .21 - .62 * (np.abs(x) * 2) ** 3.2
    a = np.arange(nr) * 2 * np.pi / nr
    V = np.stack([np.repeat(x, nr), (r[:, None] * np.cos(a)).ravel(), (r[:, None] * np.sin(a) + upp[:, None]).ravel()], -1)
    return V, rutnat(nx, nr, slut_u=False, slut_v=True)


def stygn(hop, P, N, mat, steg_=2.75, langd=2.25, tjock=.6, niva='hog', slump=0, sned=.10):
    """Lägger stygn längs en polylinje på en yta."""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    n = int(s[-1] / steg_)
    if n < 2:
        return
    if niva == 'glb':                                   # gallrad yta: tråden ligger något högre
        P, tjock = P + N * .16, tjock * 1.12
    r = np.random.default_rng(slump)
    c = (np.arange(n) + .5) * s[-1] / n + r.normal(0, .05, n)
    ip = lambda A, q: np.stack([np.interp(q, s, A[:, j]) for j in range(3)], -1)
    C, Nn = ip(P, c), norm(ip(N, c))
    T = norm(ip(P, c + .5) - ip(P, c - .5))
    B = norm(np.cross(Nn, T))
    Nn = np.cross(T, B)
    v = sned + r.normal(0, .035, n)
    T2 = T * np.cos(v)[:, None] + B * np.sin(v)[:, None]
    B2 = np.cross(Nn, T2)
    V, F = som_mall(niva)
    l = langd * r.normal(1, .03, n)
    X = C[:, None] + T2[:, None] * V[None, :, :1] * l[:, None, None] + B2[:, None] * V[None, :, 1:2] * tjock + Nn[:, None] * V[None, :, 2:3] * tjock
    Fa = (F[None] + (np.arange(n) * len(V))[:, None, None]).reshape(-1, F.shape[1])
    hop.lagg(X.reshape(-1, 3), Fa, mat, uv=np.tile(V[:, :2] * .5 + .5, (n, 1)))


def band(P, N, bredd, tjock, nr=16, uvskala=1.0, runda=2.6, slut=True):
    """Platt band (snöre) längs P med flatsidans normal N. bredd/tjock får vara arrayer."""
    n = len(P)
    T = norm(np.gradient(P, axis=0))
    B = norm(np.cross(N, T))
    Nn = np.cross(T, B)
    a = np.arange(nr) * 2 * np.pi / nr
    e = 2 / runda
    ca = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e
    sa = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e
    bredd = np.array(np.broadcast_to(bredd, n), float)
    tjock = np.array(np.broadcast_to(tjock, n), float)
    if slut:
        for i, k in ((0, .05), (-1, .05), (1, .8), (-2, .8)):
            bredd[i] *= k; tjock[i] *= k
    X = P[:, None] + B[:, None] * (ca[None, :, None] * bredd[:, None, None] / 2) + Nn[:, None] * (sa[None, :, None] * tjock[:, None, None] / 2)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    U = np.stack([np.repeat(s[:, None], nr, 1) * uvskala, np.repeat(ca[None] * .5 + .5, n, 0)], -1)
    return X.reshape(-1, 3), rutnat(n, nr, slut_u=False, slut_v=True), U.reshape(-1, 2)


# ---------------------------------------------------------------------------
# Delar
# ---------------------------------------------------------------------------
def foderdjup(o, P, d):
    x = P[..., 0]
    t = 1.9 + 0 * d
    if o.typ == 'sneaker':
        t = t + (1 - steg(-42, -18, x)) * (3.0 * steg(0, 9, d) * (1 - steg(16, 34, d)) + .5)
    elif o.typ == 'kanga':
        t = t + (1 - steg(-50, -25, x)) * .5
    else:
        t = t - .6
    return t


def bygg_ovandel(o, R, mats):
    Y = o.y
    nu, nw = R['nu'], R['nw']
    fin = R['som'] != 'lag'
    u = np.arange(nu) / nu
    U, W = np.meshgrid(u, np.linspace(0, 1, nw), indexing='ij')
    P = Y.P(U, W)
    N = Y.N(U, W)
    d = Y.kantavst(P.reshape(-1, 3)).reshape(U.shape)
    f = o.falt(P, d)
    h = o.hojd(P, d, f, fin=fin)
    sk = o.skugga(P, d, f)
    X = P + N * h[..., None]
    # rundad skaftkant ner till fodret
    t = foderdjup(o, P[:, -1], d[:, -1])
    e = norm(P[:, -1] - P[:, -2])
    ro = (h[:, -1] + t) / 2
    mitt = P[:, -1] + N[:, -1] * (h[:, -1] - ro)[:, None]
    fi = np.linspace(0, np.pi, 11 if fin else 5)[1:]
    rull = mitt[:, None] + ro[:, None, None] * (np.cos(fi)[None, :, None] * N[:, None, -1] + .85 * np.sin(fi)[None, :, None] * e[:, None])
    # pinnkant: lädret viks in under foten
    inn = norm(-np.stack([N[:, 0, 0], N[:, 0, 1], 0 * N[:, 0, 0]], -1))
    ks = np.array([10., 6., 2.5, .7]) if fin else np.array([9., 1.])
    pinne = X[:, :1] + inn[:, None] * ks[None, :, None] + np.array([0, 0, -1.]) * (.5 * (ks > 1))[None, :, None]
    A = np.concatenate([pinne, X, rull], 1)
    S = np.concatenate([np.repeat(sk[:, :1], len(ks), 1), sk, np.full(rull.shape[:2], .35)], 1)
    nv = A.shape[1]
    uv = np.stack([np.repeat(u[:, None], nv, 1) * Y.omkrets / 100, np.repeat(np.linspace(0, 1, nv)[None], nu, 0)], -1)
    o.rutnat_ovandel = (A, S, len(ks), nw, rull.shape[1])
    hop = Hop()
    hop.lagg(A, rutnat(nu, nv), 0, uv, S)
    # sömmar: konturer av fälten i (u,w)
    gu, gw = np.arange(1200) / 1200, np.linspace(0, 1, 190)
    Ug, Wg = np.meshgrid(gu, gw, indexing='ij')
    Pg = Y.P(Ug, Wg)
    dg = Y.kantavst(Pg.reshape(-1, 3)).reshape(Ug.shape)
    fg = o.falt(Pg, dg)
    rader = [(k, r, j) for k, rr in o.SOMMAR[o.typ].items() if k in fg for j, r in enumerate(rr)]
    if o.typ != 'ballerina':
        rader.append(('topp', o.TOPPSOM, 0))
    for i, (k, r, j) in enumerate(rader):
        G = np.vstack([fg[k], fg[k][:80]])          # förbi skarven i hälen
        for c in find_contours(G, r):
            uu, ww = c[:, 0] / 1200, c[:, 1] / 189
            Pc = Y.P(uu, ww)
            dc = Y.kantavst(Pc)
            skarv = (uu >= .03) & (uu < 1.03)       # varje varv sys en gång
            fc = o.falt(Pc, dc)
            if k == 'topp':
                ok = fc['oglerad' if o.typ == 'sneaker' else 'skaft'] > 2.6
            else:
                ok = o.giltig(k, Pc, fc, j) & (dc > (1.2 if k in ('oglerad', 'flik') else 2.5))
            ok &= skarv
            for bit in np.split(np.arange(len(ok)), np.flatnonzero(np.diff(ok.astype(int))) + 1):
                if len(bit) > 12 and ok[bit[0]]:
                    Pp, Nn = o.pa_ytan(uu[bit], ww[bit])
                    Pp = gaussian_filter1d(Pp, 1.5, axis=0, mode='nearest')
                    stygn(hop, Pp, Nn, 1, niva=R['som'], slump=i, steg_=2.75 if fin else 3.4, langd=2.25 if fin else 2.7, tjock=.6 if fin else .66)
    return hop.objekt('ovandel', mats, o.typ)


def hojd_vid(o, U, W):
    P = o.y.P(U, W)
    d = o.y.kantavst(P.reshape(-1, 3)).reshape(np.shape(U))
    return P, o.y.N(U, W), o.hojd(P, d, o.falt(P, d), hal=False), d


def bygg_detaljer(o, mats):
    """Kantband och rosett (ballerina), råkant och hank (känga). Hör till noden ovandel."""
    Y, ut = o.y, {}
    nu = 560
    u = np.arange(nu + 1) / nu
    wl = np.interp(u, np.linspace(0, 1, len(Y.wl)), Y.wl)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Y.P(u, np.ones(nu + 1)), axis=0), axis=1))]

    def remsa(namn, dut, hut, din, hin, n_rull, mat):
        """Band som viks över skaftkanten: dut/din = avstånd ner från kanten ut- och invändigt."""
        dut, din = np.array(dut, float), np.array(din, float)
        U, W = np.broadcast_arrays(u[:, None], 1 - dut[None] / wl[:, None])
        P, N, h, _ = hojd_vid(o, U, W)
        if namn.endswith('snitt'):                      # råkanten finns bara på skaftpanelen, inte på plösens rot
            h = h - 2.2 * (1 - steg(.3, 1.2, o.falt(P, h)['skaft']))
        yttre = P + N * (h + np.array(hut)[None])[..., None]
        U2, W2 = np.broadcast_arrays(u[:, None], 1 - din[None] / wl[:, None])
        P2, N2 = Y.P(U2, W2), Y.N(U2, W2)
        dj = foderdjup(o, P2.reshape(-1, 3), np.broadcast_to(din, U2.shape).ravel()).reshape(U2.shape)
        inre = P2 - N2 * (dj + np.array(hin)[None])[..., None]
        a, b = yttre[:, -1], inre[:, 0]
        c, r = (a + b) / 2, np.linalg.norm(a - b, axis=1) / 2
        e = norm(Y.P(u, np.ones(nu + 1)) - Y.P(u, np.full(nu + 1, .985)))
        n = norm(a - b)
        fi = np.linspace(0, np.pi, n_rull + 2)[1:-1]
        rull = c[:, None] + r[:, None, None] * (np.cos(fi)[None, :, None] * n[:, None] + np.sin(fi)[None, :, None] * e[:, None])
        A = np.concatenate([yttre, rull, inre], 1)
        A[-1] = A[0]
        l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=1), axis=2).mean(0))]
        hop = Hop()
        hop.lagg(A, rutnat(*A.shape[:2], slut_u=False), 0, np.stack(np.meshgrid(s, l, indexing='ij'), -1))
        ut[namn] = hop.objekt(namn, [mat], o.typ)

    if o.typ == 'ballerina':
        P, N, h, _ = hojd_vid(o, u, 1 - 5.1 / wl)
        remsa('ovandel__band', [6.3, 6.25, 6.05, 5.6, 4.5, 3.2, 2., 1., .3], [-.3, .3, .62, .78, .85, .88, .88, .86, .8], [.3, 1.5, 3., 4.4, 5., 5.15], [.45, .5, .5, .45, .25, -.2], 6, mats['band'])
        ut['ovandel__rosett'] = rosett(o, mats['band'])
        hop = Hop()
        stygn(hop, P + N * (h + .66)[:, None], N, 0, niva='glb', slump=3, steg_=2.5, langd=1.9, tjock=.42)
        ut['ovandel__bandsom'] = hop.objekt('ovandel__bandsom', [mats['stygn']], o.typ)
    if o.typ == 'kanga':
        remsa('ovandel__snitt', [.6, .5, .3, .1], [-.35, .06, .12, .12], [.1, .3, .5, .6], [.12, .12, .06, -.35], 5, mats['snitt'])
        # hank: läderögla över hälkanten
        P, N, h, _ = hojd_vid(o, np.zeros(2), 1 - np.array([24., 2.]) / wl[0])
        z, x = P[:, 2], P[:, 0] - h
        ny = P[1, 2]
        xz = np.array([(x[0] - 1.6, z[0]), (x[1] - 1.7, ny - 9), (x[1] - 2.0, ny + 2), (x[1] - 1.6, ny + 11), (x[1] + 2.6, ny + 16.5), (x[1] + 7.0, ny + 11), (x[1] + 6.4, ny + 1), (x[1] + 6.8, ny - 14)])
        t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(xz, axis=0), axis=1))]
        q = PchipInterpolator(t, xz)(np.linspace(0, t[-1], 70))
        q = gaussian_filter1d(q, 1.6, axis=0, mode='nearest')
        T = norm(np.gradient(q, axis=0))
        V, F, uv = band(np.c_[q[:, 0], np.zeros(70), q[:, 1]], np.c_[-T[:, 1], np.zeros(70), T[:, 0]], 19., 2.0, 24, runda=7.)
        hop = Hop()
        hop.lagg(V, F, 0, np.c_[uv[:, 0], uv[:, 1] * 19])
        n = np.c_[-T[:, 1], np.zeros(70), T[:, 0]]
        for k in (-7.2, 7.2):
            stygn(hop, np.c_[q[:, 0], np.full(70, k), q[:, 1]][2:40] + n[2:40] * .95, n[2:40], 1, niva='glb', slump=9)
        ut['ovandel__hank'] = hop.objekt('ovandel__hank', [mats['ovandel'], mats['stygn']], o.typ)
    return ut


def rosett(o, mat):
    """Liten knuten rosett av rundsnodd mitt fram på öppningen."""
    Y = o.y
    U, W = np.meshgrid(np.linspace(o.u0 - .22, o.u0 + .22, 260), np.linspace(.3, 1, 120), indexing='ij')
    P, N, h, _ = hojd_vid(o, U, W)
    P = (P + N * h[..., None]).reshape(-1, 3)
    tr = cKDTree(P[:, :2])
    k = Y.P(np.array([o.u0]), np.array([1 - 3.4 / np.interp(o.u0, np.linspace(0, 1, len(Y.wl)), Y.wl)]))[0]

    def bana(pkt, n):
        p = np.array(pkt, float)
        t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        q = CubicSpline(t, p)(np.linspace(0, t[-1], n))
        xy = np.c_[k[0] + q[:, 0], k[1] + q[:, 1]]
        d, i = tr.query(xy, k=6)
        z = gaussian_filter1d(P[i, 2].mean(1), 3, mode='nearest')
        return np.c_[xy, z + q[:, 2]]
    hop = Hop()
    # (framåt, åt sidan, upp från ytan), sista: 1 = lös ände med knut
    banor = [([(0, 0, 2.8), (-3.4, -6, 5.2), (-6.0, -15, 7.4), (-4.0, -23.5, 6.8), (1.0, -25, 4.4), (3.0, -16.5, 2.9), (1.9, -7, 2.4), (0, 0, 2.6)], 80, 0),
             ([(0, 0, 2.8), (-4.2, 5.5, 5.6), (-7.4, 13.5, 8.4), (-6.0, 22, 8.0), (-1.0, 24, 5.4), (2.2, 16.5, 3.1), (1.7, 7, 2.4), (0, 0, 2.6)], 80, 0),
             ([(0, 0, 2.6), (5.0, -3.6, 3.4), (11.5, -6.6, 2.1), (19, -7.6, 1.9), (25, -6.6, 1.9)], 60, 1), ([(0, 0, 2.6), (4.6, 4.2, 3.4), (9.5, 9.6, 2.3), (15.5, 14.0, 1.9), (20.5, 16.0, 1.9)], 60, 1)]
    for pkt, n, los in banor:
        X = bana(pkt, n)
        T = norm(np.gradient(X, axis=0))
        N_ = norm(np.cross(T, np.cross([0, 0, 1.], T)))
        l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]
        knut = 1.9 * np.exp(-((l[-1] - l - 3.4) / 1.35) ** 2) * los
        V, F, uv = band(X + N_ * knut[:, None] * .4, N_, 2.7 + knut, 2.5 + knut, 10, runda=2.)
        hop.lagg(V, F, 0, np.c_[uv[:, 0], uv[:, 1] * 8])
    # knuten: ett varv snodd om mitten
    a = np.linspace(0, 2 * np.pi, 29)
    c = np.array([k[0], k[1], P[tr.query(k[:2])[1], 2] + 2.7])
    X = c + np.c_[3.5 * np.cos(a), .5 * np.sin(a * .5), 2.7 * np.sin(a)]
    T = np.c_[-3.5 * np.sin(a), 0 * a, 2.7 * np.cos(a)]
    V, F, uv = band(X, norm(np.cross(T, [0, 1., 0])), 4.4, 2.6, 10, runda=2.3, slut=False)
    hop.lagg(V, F, 0, np.c_[uv[:, 0], uv[:, 1] * 6])
    return hop.objekt('ovandel__rosett', [mat], o.typ)


def bygg_foder(o, R, mats):
    Y = o.y
    nu, nw = R['foder']
    u = np.arange(nu) / nu
    w = 1 - np.linspace(0, 1, nw) ** 1.4            # tätare nära kanten
    U, W = np.meshgrid(u, w, indexing='ij')
    P = Y.P(U, W)
    N = Y.N(U, W)
    d = Y.kantavst(P.reshape(-1, 3)).reshape(U.shape)
    X = P - N * (foderdjup(o, P, d) - .02)[..., None]
    X[..., 2] = np.maximum(X[..., 2], o.m['z0'] + .3)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X[0], axis=0), axis=1))]
    uv = np.stack([np.repeat(u[:, None], nw, 1) * Y.omkrets / 100, np.repeat(s[None], nu, 0) / 100], -1)
    hop = Hop()
    hop.lagg(X, rutnat(nu, nw), 0, uv, .9 * steg(5, 55, d))
    return hop.objekt('foder', mats, o.typ)


def bygg_plos(o, R, mats):
    V = o.vrist
    nt, nr = R['plos']
    fin = R['som'] != 'lag'
    kanga = o.typ == 'kanga'
    t0, t1 = -7.0, V.tmax + (31 if kanga else 27)
    e = np.linspace(0, 1, nt)
    t = t0 + (t1 - t0) * (.35 * (.5 - .5 * np.cos(np.pi * e)) + .65 * e)
    halv0 = np.interp(t, [t0, t0 + 30, V.topp - 6, V.tmax + 5, t1], [18, 22, 25, 25, 24] if kanga else [17, 21, 23.5, 20.5, 22.5])
    halv0 = gaussian_filter1d(halv0, nt / 40, mode='nearest')
    ut_ = np.sqrt(np.clip(1 - np.clip(1 - (t1 - t) / (17. if kanga else 9.), 0, 1) ** (2.5 if kanga else 3.2), 0, 1))
    in_ = np.sqrt(np.clip(1 - np.clip(1 - (t - t0) / 6, 0, 1) ** 2.4, 0, 1))
    halv = halv0 * np.maximum(ut_ * in_, .015)
    tj = np.interp(t, [t0, 12, V.topp - 8, V.tmax + 6, t1], [2.4, 2.8, 3.2, 3.2, 3.0] if kanga else [2.4, 3.2, 5.0, 7.4, 7.2])
    tj = tj * np.maximum(np.sqrt(np.clip(1 - np.clip(1 - (t1 - t) / 3.8, 0, 1) ** 2, 0, 1)), .05)
    a = np.arange(nr) * 2 * np.pi / nr
    ca = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .62
    sa = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .78
    yc, under = 2.2, 5.0 if kanga else 3.6                            # under: plats för ovandel + snöre

    def bas(tq, yq):
        m = V.yta(tq, np.full_like(tq, yc))
        r = V.yta(tq, yq + yc) - m
        flack = np.maximum(r, -yq ** 2 / np.interp(tq, [V.topp - 10, V.tmax + 24], [75, 100]))
        return m + r + (flack - r) * steg(V.topp - 26, V.topp - 2, tq) - under + (-1.6 if kanga else 3.2) * steg(V.topp - 16, V.tmax + 4, tq)
    yy = halv[:, None] * ca[None]
    TT = np.repeat(t[:, None], nr, 1)
    h = bas(TT, yy) - .5 * tj[:, None] * (1 - sa[None])
    kd = np.minimum(halv[:, None] * (1 - np.abs(ca[None])), (t1 - t)[:, None])
    if fin:
        topp = sa[None] > .2
        if kanga:                                       # ofodrad läderplös: tvärgående veck i vristen
            for i, (tv, am, br) in enumerate([(-34, 1.1, 3.4), (-23, 1.7, 3.0), (-13, 2.2, 3.4), (-1, 1.8, 3.2), (9, 1.0, 3.6)]):
                l = V.topp + tv + 6 * brus(np.stack([yy, 0 * yy + 60 * i, 0 * yy], -1), 26, 80 + i, 2)
                h = h - am * (.65 + .5 * brus(np.stack([yy, 0 * yy + 90 * i, 0 * yy], -1), 18, 90 + i, 2)) * (gauss(TT, l, br) - .55 * gauss(TT, l + br * 1.9, br))
        else:
            h = h - topp * .5 * gauss(kd, 5.0, .7) + topp * 1.5 * steg(5.6, 13, kd) * steg(V.topp - 20, V.topp + 6, TT)
    X = V.xyz(TT, yy + yc, h)
    if fin:
        X[..., 2] += .15 * brus(X, 22, 9, 2)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X[:, nr // 4], axis=0), axis=1))]
    uv = np.stack([np.repeat(s[:, None], nr, 1) / 100, yy / 100 + .5], -1)
    hop = Hop()
    hop.lagg(X, rutnat(nt, nr, slut_u=False, slut_v=True), 0, uv, .35 * gauss(kd, 0, 2))
    if kanga:
        return hop.objekt('plos', mats, o.typ)
    # söm runt plösens topp
    tt = np.linspace(V.topp - 42, t1 - 5.0, 80)
    yk = np.clip(np.interp(tt, t, halv) - 5.0, 0, None)
    bt = np.r_[tt, np.full(20, tt[-1]), tt[::-1]]
    by = np.r_[-yk, np.linspace(-yk[-1], yk[-1], 20), yk[::-1]]
    pkt = lambda tq, yq: V.xyz(tq, yq + yc, bas(tq, yq) - .45)
    Q = pkt(bt, by)
    k = np.r_[True, np.linalg.norm(np.diff(Q, axis=0), axis=1) > .05]
    Q, bt, by = Q[k], bt[k], by[k]
    nq = norm(np.cross(pkt(bt, by + .3) - pkt(bt, by - .3), pkt(bt + .3, by) - pkt(bt - .3, by)))
    n2 = V.ram(bt)[2]
    nq *= np.sign(nq[:, 0] * n2[:, 0] + nq[:, 2] * n2[:, 1])[:, None]
    stygn(hop, Q, nq, 1, niva=R['som'], slump=77)
    return hop.objekt('plos', mats, o.typ)


def bygg_hal(o, R, mats):
    """Bockade metallöljetter."""
    na, np_ = R['hal']
    hop = Hop()
    a = np.linspace(0, np.pi, np_ - 4)
    r = np.r_[4.12, 3.225 + .875 * np.cos(a), 2.27, 2.23, 2.23]
    z = np.r_[-.4, 1.15 * np.sin(a) ** .75, -.7, -1.6, -2.4]
    a = np.arange(na) * 2 * np.pi / na
    n = len(r)
    o.halram = []
    for u, w in o.hal_uw:
        for p, nn in zip(*o.pa_ytan(u, w)):
            t = norm(np.cross(nn, [0, 1, 0.]))
            b = np.cross(nn, t)
            X = p + (np.cos(a)[:, None] * t + np.sin(a)[:, None] * b)[:, None] * r[None, :, None] + nn * z[None, :, None]
            uv = np.stack(np.meshgrid(a / 6.283, np.linspace(0, 1, n), indexing='ij'), -1)
            hop.lagg(X, rutnat(na, n), 0, uv)
            o.halram.append((p, nn))
    return hop.objekt('hal', mats, o.typ)


def snorbanor(o):
    """Banor för korssnörning: lista av (P, N) i mm."""
    V = o.vrist
    n = o.m['plats']
    hp = np.array([p for p, _ in o.halram]).reshape(2, n, 3)      # [sida, rad]
    T = np.stack([V.till(hp[0])[0], V.till(hp[1])[0]])
    Yh = hp[..., 1]
    kant = np.stack([V._p(V.L, o.hal_a)[:, 1], V._p(V.M, o.hal_a)[:, 1]])
    kanga = o.typ == 'kanga'
    over = 1.15 + (3.3 if kanga else 2.0)                         # öljett + panelhöjd + halva snöret

    def bana(pts):
        p = np.array(pts, float)                                  # (t, y, höjd över vristytan)
        s = np.r_[0, np.cumsum(np.hypot(np.diff(p[:, 0]), np.diff(p[:, 1])) + .6 * np.abs(np.diff(p[:, 2])))]
        q = gaussian_filter1d(PchipInterpolator(s, p)(np.linspace(0, s[-1], 260)), 4, axis=0, mode='nearest')
        t, y = q[:, 0], q[:, 1]
        X = V.xyz(t, y, V.yta(t, y) + q[:, 2])
        e = .4
        b = V.xyz(t, y + e, V.yta(t, y + e)) - V.xyz(t, y - e, V.yta(t, y - e))
        a = V.xyz(t + e, y, V.yta(t + e, y)) - V.xyz(t - e, y, V.yta(t - e, y))
        N = norm(np.cross(a, b))
        n2 = V.ram(t)[2]
        return X, N * np.sign(N[:, 0] * n2[:, 0] + N[:, 2] * n2[:, 1])[:, None]

    def ner(s, i):                                                # utifrån ner i hål i på sida s
        y, t = Yh[s, i], T[s, i]
        return [(t, y, -2.5), (t, y, .8), (t, y - np.sign(y - 2) * 1.6, over + .55)]
    ut = []
    if o.typ == 'sneaker':                                        # raka band, ett enda snöre i serpentin
        r = np.random.default_rng(4)
        for i in range(n):
            a, b = r.normal(0, .45, 2)
            y0, y1, t0, t1 = Yh[0, i], Yh[1, i], T[0, i], T[1, i]
            ut.append(bana([(t0, y0, -3.0), (t0, y0, .6), (t0 + .2, y0 + 1.5, over + .55), (t0 + a, kant[0, i] - .8, over + .45), (t0 + a + (t1 - t0) * .28, y0 * .5 + 1, over - .5),
                            ((t0 + t1) / 2 + (a + b) / 2, 2.2, over - 1.0), (t1 + b - (t1 - t0) * .28, y1 * .5 + 1, over - .5), (t1 + b, kant[1, i] + .8, over + .45), (t1 + .2, y1 - 1.5, over + .55),
                            (t1, y1, .6), (t1, y1, -3.0)]))
            if i < n - 1:
                s = i % 2
                tu, yu = T[s, i + 1], Yh[s, i + 1]
                ut.append(bana([(T[s, i], Yh[s, i], -2.4), (T[s, i] + 2.5, Yh[s, i], -3.0), ((T[s, i] + tu) / 2, (Yh[s, i] + yu) / 2, -3.1), (tu - 2.5, yu, -3.0), (tu, yu, -2.4)]))
        return ut
    tm = T[:, 0].mean()
    ut.append(bana(ner(0, 0) + [(tm - .6, Yh[0, 0] * .45 + 1, over + .15), (tm - .9, 2.3, over - .4), (tm - .6, Yh[1, 0] * .45 + 1, over + .15)] + ner(1, 0)[::-1]))
    for i in range(n - 2):                                        # översta hålet lämnas tomt, ändarna hänger
        for s in (0, 1):
            m = 1 - s
            y0, t0, y1, t1 = Yh[s, i], T[s, i], Yh[m, i + 1], T[m, i + 1]
            s0, s1 = np.sign(y0 - 2), np.sign(y1 - 2)
            Yf = lambda f: y0 + (y1 - y0) * f
            Tf = lambda f: t0 + (t1 - t0) * f
            ovan = s == i % 2                                     # växla vilken som ligger överst
            if i == 0:                                            # kommer inifrån, under kanten
                p = [(t0 + 1.0, y0 + s0, -3.0), (t0 + 1.5, kant[s, 0] - s0, -2.6), (Tf(.38), Yf(.38), -1.2 if ovan else -2.6),
                     (Tf(.5), Yf(.5), 1.3 if ovan else -3.0), (Tf(.62), Yf(.62), -.2 if ovan else -2.6)]
            else:
                p = [(t0, y0, -2.5), (t0, y0, .8), (t0 + .6, y0 - s0 * 1.7, over + .5), (t0 + 2.2, kant[s, i] + s0 * .3, over - .7), (Tf(.5), Yf(.5), 1.4 if ovan else -3.0)]
            yk = kant[m, i] * .35 + kant[m, i + 1] * .65
            p += [(Tf(.78), yk - s1 * 2.6, -2.2), (Tf(.86), yk + s1, -3.2), (t1, y1, -3.6)]
            ut.append(bana(p))
    # lösa ändar: ut genom näst översta hålet och ner längs skaftet
    U, W = np.meshgrid(np.linspace(0, 1, 700, endpoint=False), np.linspace(.02, 1, 160), indexing='ij')
    P, Nn = o.y.P(U, W).reshape(-1, 3), o.y.N(U, W).reshape(-1, 3)
    for s, langd, bak in ((0, 92, 9), (1, 84, 7)):
        m = (P[:, 1] < 0) if s == 0 else (P[:, 1] > 4)
        tr = cKDTree(P[m][:, [0, 2]])
        p0, n0 = o.halram[s * n + n - 2]
        q = np.linspace(0, 1, 120)[1:]
        z = p0[2] - langd * q
        x = p0[0] - bak * np.sin(q * 2.0) + 9 * q ** 2 + 2.2 * np.sin(q * 9 + s)
        i = tr.query(np.c_[x, z])[1]
        fri = 2.6 + 3.2 * np.sin(np.pi * q ** .7) + 1.2 * steg(0, .08, q)
        X = np.vstack([p0 - n0 * 3.0, p0 - n0 * 1., p0 + n0 * 1.6, p0 + n0 * 3.6 + [0, 0, -.8], P[m][i] + Nn[m][i] * fri[:, None]])
        X = np.vstack([X[:3], gaussian_filter1d(X, 4.5, axis=0, mode='nearest')[3:]])
        X = gaussian_filter1d(X, 1.5, axis=0, mode='nearest')
        N = np.vstack([np.tile(Nn[m][i[0]], (4, 1)), Nn[m][i]])
        ut.append((X, norm(gaussian_filter1d(N, 3, axis=0, mode='nearest'))))
    return ut


def bygg_snoren(o, R, mats, extra=()):
    hop = Hop()
    n, nr = R['snore']
    o.snorbanor = snorbanor(o)
    for X, N in o.snorbanor:
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]
        q = np.linspace(0, s[-1], max(n, int(s[-1] / 1.6)) if o.typ == 'kanga' else n)
        P = np.stack([np.interp(q, s, X[:, j]) for j in range(3)], -1)
        Nn = norm(np.stack([np.interp(q, s, N[:, j]) for j in range(3)], -1))
        dh = o.haltrad.query(P)[0]                                # smalare genom hålen
        if o.typ == 'kanga':
            V, F, uv = band(P, Nn, 4.3, 4.1, nr, uvskala=1 / 10., runda=2.)
        else:
            V, F, uv = band(P, Nn, 4.0 + 3.0 * steg(1.5, 8, dh), 1.9 - .55 * steg(1.5, 7, dh), nr, uvskala=1 / 10.)
        hop.lagg(V, F, 0, uv)
    for V, F, uv in extra:
        hop.lagg(V, F, 0, uv)
    return hop.objekt('snoren', mats, o.typ)


def ring_vid(o, z):
    """Ovandelens kontur (xy) på höjden z (tal eller 2400 värden)."""
    n = 2400
    P = o.y.P(np.repeat((np.arange(n) / n)[:, None], 60, 1), np.repeat(np.linspace(0, .5, 60)[None], n, 0))
    zz = np.broadcast_to(z, n)
    i = np.maximum(np.argmax(P[..., 2] >= zz[:, None], axis=1), 1)
    r = np.arange(n)
    a, b = P[r, i - 1], P[r, i]
    t = (zz - a[:, 2]) / (b[:, 2] - a[:, 2] + 1e-9)
    return (a + (b - a) * t[:, None])[:, :2]


def plannormal(K):
    T = norm(np.roll(K, -1, 0) - np.roll(K, 1, 0))
    return np.stack([T[:, 1], -T[:, 0]], -1)


def mittlinje(K, L0=-98, L1=88):
    """Punkt på skons längdaxel som varje randpunkt krymper mot."""
    x = np.clip(K[:, 0], L0, L1)
    return np.c_[x, np.interp(x, [-130, -40, 60, 130], [0, -3, 0, 5])]


def tata(prof, maxsteg):
    """Förtätar en profil [(o, z, från överkant)]."""
    p = np.array(prof, float)
    ut = [p[:1]]
    for a, b in zip(p[:-1], p[1:]):
        k = 1 if a[2] != b[2] and abs(b[1] - a[1]) < 0 else max(1, int(np.ceil(max(np.hypot(b[0] - a[0], b[1] - a[1]) if a[2] == b[2] else 6, .1) / maxsteg)))
        ut.append(a + (b - a) * (np.arange(1, k + 1) / k)[:, None])
    return np.concatenate(ut)


TAND = 7.0                                              # tändernas delning i mm


def sagtand(x, hojd=2.7):
    return hojd * ((x / TAND) % 1.) * steg(-112, -107, x) * (1 - steg(112, 119, x))


def sulrelief(s, x, z, tp):
    """Räfflad tåpanel och hälfält på gummisulan (mm utåt). z = höjd över mark, tp = under överkanten."""
    fram = np.minimum(x - (63 + .95 * z), 400)
    bak = -133.5 - x
    f = np.minimum(np.maximum(fram * .72, bak), np.minimum(z - 4.6, tp - 5.6))
    platta = steg(0, .35, f)
    rut = np.abs(np.sin(np.pi * (s + 1.5 * z) / 2.0)) * np.abs(np.sin(np.pi * (s - 1.5 * z) / 2.0))
    inre = steg(.9, 1.2, f)
    return .28 * platta - .26 * inre + .42 * inre * rut ** .8


def bygg_yttersula(o, R, mats):
    typ, n = o.typ, R['sula']
    fin = R['som'] == 'hog'
    x_u = o.y.sulkant(np.arange(2400) / 2400)[:, 0]
    if typ == 'sneaker':
        zt = np.interp(x_u, [-140, -66, 0, 33, 82, 115, 139], [25.2, 21, 18.1, 17.8, 18.2, 17.8, 17])
        zref, golv = zt, 10.6
        # (o = utanför ovandelen, z, 1 = räknat från överkant / 0 = från marken)
        prof = [(-2.6, golv, 0), (-1.4, golv + .5, 0), (-.7, golv + 1.8, 0), (-.2, -2.2, 1), (.2, -.7, 1), (.8, -.08, 1), (1.6, 0, 1), (2.4, -.15, 1), (3.0, -.6, 1), (3.3, -1.3, 1),
                (3.35, -2.1, 1), (3.15, -2.6, 1), (2.6, -2.95, 1), (2.45, -3.4, 1), (2.6, -3.85, 1), (3.2, -4.2, 1), (3.6, -4.7, 1),
                (3.75, -5.8, 1), (3.8, 7.0, 0), (3.78, 4.4, 0), (3.7, 3.75, 0), (3.45, 3.55, 0), (3.45, 3.25, 0), (3.65, 3.05, 0), (3.6, 1.2, 0), (3.3, .35, 0), (2.6, 0, 0), (0, 0, 0), (-3, 0, 0)]
    elif typ == 'kanga':
        zt = np.full(2400, 24.0)
        zref, golv = zt + .5, 20.8
        prof = [(-2.6, golv, 0), (-1.2, golv + .6, 0), (-.4, 23.0, 0), (.4, 23.9, 0), (1.4, 24.0, 0), (2.4, 23.7, 0), (3.2, 23.55, 0), (4.2, 23.8, 0), (5.4, 23.7, 0), (6.1, 23.0, 0),
                (6.25, 22.0, 0), (6.2, 20.7, 0), (5.8, 20.35, 0), (5.8, 20.05, 0), (6.2, 19.7, 0), (6.25, 18.6, 0), (6.2, 17.1, 0), (5.9, 16.6, 0),
                (5.6, 16.3, 0), (5.6, 15.9, 0), (6.1, 15.5, 0), (6.3, 14.8, 0), (6.35, 10.2, 0), (6.35, 9.5, 0), (6.35, 9.0, 0), (6.3, 6.0, 0), (6.2, 3.0, 0), (5.8, 1.2, 0), (4.9, .3, 0), (3.2, 0, 0), (0, 0, 0), (-4, 0, 0)]
    else:
        zt = np.full(2400, 5.6)
        zref, golv = zt + .4, 4.0
        prof = [(-2.0, golv, 0), (-1.0, golv + .2, 0), (-.3, 4.9, 0), (.2, 5.45, 0), (.7, 5.6, 0), (1.2, 5.35, 0), (1.5, 4.8, 0), (1.55, 3.6, 0), (1.5, 2.0, 0),
                (1.3, 1.0, 0), (.8, .35, 0), (.1, .02, 0), (-1.5, 0, 0), (-4, 0, 0)]
    zt = gaussian_filter1d(zt, 40, mode='wrap')
    K = gaussian_filter1d(ring_vid(o, zref), 3, axis=0, mode='wrap')
    if R['som'] == 'glb' and typ == 'sneaker':          # kolumner precis på var sida om varje tand
        t = np.arange(2401)
        fas = np.r_[K[:, 0], K[0, 0]] / TAND
        i = np.flatnonzero(np.floor(fas[:-1]) != np.floor(fas[1:]))
        kors = i + (np.maximum(np.floor(fas[i]), np.floor(fas[i + 1])) - fas[i]) / (fas[i + 1] - fas[i])
        kors = kors[np.r_[True, np.diff(kors) > 3]]
        q = np.sort(np.r_[kors - .3, kors + .3, [x for x in np.arange(0, 2400, 6.) if np.abs(kors - x).min() > 2.5]]) % 2400
        q = np.unique(q)
        n = len(q)
        K = np.stack([np.interp(q, t, np.r_[K[:, j], K[0, j]]) for j in (0, 1)], -1)
        zt = np.interp(q, t, np.r_[zt, zt[0]])
    elif R['som'] == 'glb' and typ == 'kanga':          # tolv kolumner per klack, fler där den viker av
        sr = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([K, K[:1]]), axis=0), axis=1))]
        antal = round(sr[-1] / 11.5)
        fas_k = np.array([0, .11, .22, .335, .355, .43, .5, .57, .645, .665, .78, .89])
        q = np.interp(((np.arange(antal)[:, None] + fas_k) / antal).ravel() * sr[-1], sr, np.arange(2401))
        n = len(q)
        K = np.stack([np.interp(q, np.arange(2401), np.r_[K[:, j], K[0, j]]) for j in (0, 1)], -1)
        zt = zt[:n]
        fas_k = np.tile(fas_k, antal)
    else:
        idx = np.arange(n) * 2400 // n
        K, zt = K[idx], zt[idx]
    Nn = plannormal(K)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(K, axis=0), axis=1))]
    omk = s[-1] + np.linalg.norm(K[0] - K[-1])
    C = mittlinje(K)
    prof = tata(prof, R['sulp']) if fin else np.array(prof, float)
    oo = prof[:, 0][None]
    # punkter med fr mellan 0 och 1 ligger mellan de två höjdsystemen
    if typ == 'sneaker':
        pr = np.array(prof)
        A0 = np.zeros((n, len(pr)))
        fast = (pr[:, 2] == 0) | (pr[:, 2] == 1)
        zfast = np.where(pr[:, 2][None] == 1, zt[:, None] + pr[:, 1][None], pr[:, 1][None])
        fi_ = np.flatnonzero(fast)
        for j in range(len(pr)):
            if fast[j]:
                A0[:, j] = zfast[:, j]
            else:
                a, b = fi_[fi_ < j].max(), fi_[fi_ > j].min()
                k = abs(pr[j, 2] - pr[a, 2])
                A0[:, j] = zfast[:, a] * (1 - k) + zfast[:, b] * k
        zz = A0
    else:
        zz = np.repeat(prof[:, 1][None], n, 0)
    X = np.concatenate([K[:, None] + Nn[:, None] * oo[..., None], zz[..., None]], -1)
    utsida = np.arange(len(prof))[None] > np.argmax(prof[:, 0] > 1.0)
    sk = np.zeros(X.shape[:2])
    if fin or (R['som'] == 'glb' and typ == 'kanga'):
        ut = np.zeros(X.shape[:2])
        if typ == 'sneaker':
            ut += sulrelief(s[:, None], X[..., 0], zz, zt[:, None] - zz) * utsida
        if typ == 'kanga':
            fas = fas_k if R['som'] == 'glb' else (s / (omk / round(omk / 11.5))) % 1
            jack = 1 - steg(.29, .33, np.abs(fas - .5) * 2)[:, None]
            X[..., 2] += jack * np.where(utsida & (zz < 9.3), (6.2 - .6 * zz).clip(0), 0)
            ut -= 3.4 * jack * np.where(utsida, 1 - steg(9.05, 9.45, zz), 0) * (oo > 0)
        ut += utsida * .07 * brus(X, 9, 11, 2) * fin
        X[..., :2] += Nn[:, None] * ut[..., None]
        sk = np.clip(sk + .9 * np.exp(-np.clip(zz, 0, None) / 1.6) * (oo > .5), 0, 1)
    if typ == 'sneaker':                                # sågtandat slitlager tvärs över sulan
        X[..., 2] += sagtand(X[..., 0]) * np.where(utsida, (1 - zz / 3.0).clip(0, 1), 0)
    valv = lambda x: steg(-57, -54, x) * (1 - steg(-20, 42, x))
    klack = lambda x: 1 - steg(-73, -70.5, x)
    if typ == 'kanga':
        X[..., 2] += 6.5 * valv(X[..., 0]) * np.where(utsida, 1 - steg(0, 16, zz), 0)
    if typ == 'ballerina':
        kl = klack(X[..., 0])
        X[..., 2] -= kl * lyft(X[..., 0], typ) * np.where(utsida, 1 - steg(0, 5.0, zz), 0)
        X[..., :2] -= Nn[:, None] * (kl * .7 * np.where(utsida, 1 - steg(-2, 3, X[..., 2]), 0))[..., None]
    # inre golv (mot mittlinjen) + profil + undersida
    nk = 26 if fin else 6
    kr = np.linspace(1, 0, nk)
    start, slut = X[:, 0], X[:, -1]
    Cg, Cb = np.c_[C, start[:, 2]], np.c_[C, slut[:, 2]]
    gy = Cg[:, None] + (start - Cg)[:, None] * (1 - kr)[None, :, None]
    ub = Cb[:, None] + (slut - Cb)[:, None] * kr[None, :, None]
    if typ == 'kanga':
        ub[:, 1:, 2] = 6.5 * valv(ub[:, 1:, 0])
    elif typ == 'ballerina':
        ub[:, 1:, 2] = -klack(ub[:, 1:, 0]) * lyft(ub[:, 1:, 0], typ)
    else:
        ub[:, 1:, 2] = sagtand(ub[:, 1:, 0])
    if fin and typ == 'kanga':                      # mönster under sulan
        tt = (np.abs(ub[..., 1]) * .8 + ub[..., 0]) / 6.5
        ub[:, 1:, 2] += 1.5 * (1 - steg(.25, .40, np.abs((tt[:, 1:] % 1) - .5) * 2))
    A = np.concatenate([gy[:, :-1], X, ub[:, 1:]], 1)
    S = np.concatenate([np.zeros((n, nk - 1)), sk, np.full((n, nk - 1), .6)], 1)
    nv = A.shape[1]
    lz = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A[0], axis=0), axis=1))]
    uv = np.stack([np.repeat(s[:, None], nv, 1) / 100, np.repeat(lz[None], n, 0) / 100], -1)
    hop = Hop()
    if R['som'] == 'glb':                               # sidan får egen UV och egen inbakad normalkarta
        j0 = nk - 1 + int(np.argmax(prof[:, 0] >= .7))
        j1 = nk - 1 + int(len(prof) - 1 - np.argmax(prof[::-1, 0] >= 2.6))
        if typ == 'kanga':                              # läderranden slutar där gummit tar vid
            j0 = nk - 1 + 17
        hop.lagg(A[:, :j0 + 1], rutnat(n, j0 + 1, vand=True), 3 if typ == 'kanga' else 0, uv[:, :j0 + 1] * 100, S[:, :j0 + 1])
        hop.lagg(A[:, j1:], rutnat(n, nv - j1, vand=True), 0, np.stack([A[:, j1:, 0], A[:, j1:, 1]], -1), S[:, j1:])
        B = np.concatenate([A[:, j0:j1 + 1], A[:1, j0:j1 + 1]])
        lb = np.concatenate([np.zeros((n + 1, 1)), np.cumsum(np.linalg.norm(np.diff(B, axis=1), axis=2), 1)], 1)
        su = np.r_[s, omk]
        uvb = np.stack([np.repeat(su[:, None] / omk, B.shape[1], 1), 1 - lb / lb[:, -1:]], -1)
        Sb = np.concatenate([S[:, j0:j1 + 1], S[:1, j0:j1 + 1]])
        hop.lagg(B, rutnat(n + 1, B.shape[1], slut_u=False, vand=True), 2, uvb, Sb)
        o.sulsida = dict(B=B, lb=lb, s=su, omk=omk, zt=np.r_[zt, zt[0]])
    else:
        hop.lagg(A, rutnat(n, nv, vand=True), 0, uv, S)
    slinga = lambda B: np.vstack([B, B[:1]])
    if typ == 'sneaker':
        stygn(hop, slinga(np.c_[K + Nn * 2.62, zt - 3.4]), slinga(np.c_[Nn, np.zeros(n)]), 1, steg_=5.4, langd=4.7, tjock=.85, niva=R['som'], slump=5, sned=.05)
    if typ == 'kanga':
        stygn(hop, slinga(np.c_[K + Nn * 3.3, np.full(n, 23.66)]), np.tile([0, 0, 1.], (n + 1, 1)), 1, steg_=4.6, langd=3.8, tjock=1.0, niva=R['som'], slump=5, sned=.12)
    o.sulkontur = K + Nn * prof[:, 0].max()
    return hop.objekt('yttersula', mats, typ)


def bygg_innersula(o, R, mats):
    n = 500 if R['som'] == 'hog' else 90
    zi = o.m['innersula']
    K = gaussian_filter1d(ring_vid(o, zi + 1.0), 6, axis=0, mode='wrap')[np.arange(n) * 2400 // n]
    Nn = plannormal(K)
    C = mittlinje(K)
    if o.typ == 'ballerina':
        i = 1.75
        prof = [(-i - 1, zi - 2.6), (-i - .1, zi - 2.3), (-i, zi - 1.4), (-i, zi + .1), (-i - .3, zi + .5), (-i - .9, zi + .65), (-i - 2, zi + .5), (-i - 6, zi + .1)]
    else:
        i = 2.35
        prof = [(-i - 1.2, zi - 4.2), (-i - .2, zi - 3.8), (-i, zi - 2.6), (-i, zi + 1.6), (-i - .25, zi + 2.4), (-i - .8, zi + 2.75), (-i - 1.7, zi + 2.5), (-i - 3.5, zi + 1.6), (-i - 7, zi + .6)]
    prof = np.array(prof)
    X = np.concatenate([K[:, None] + Nn[:, None] * prof[None, :, :1], np.repeat(prof[None, :, 1:], n, 0)], -1)
    nk = 22 if R['som'] == 'hog' else 6
    kr = np.linspace(1, 0, nk)
    topp, bot = np.c_[C, np.full(n, zi)], np.c_[C, np.full(n, prof[0, 1])]
    T = topp[:, None] + (X[:, -1] - topp)[:, None] * kr[None, :, None]
    T[..., 2] = zi + (X[:, -1:, 2] - zi) * kr[None] ** 2 + 2.2 * gauss(T[..., 0], -28, 22) * steg(2, 26, T[..., 1])  # hålfot
    Bb = bot[:, None] + (X[:, 0] - bot)[:, None] * (1 - kr)[None, :, None]
    A = np.concatenate([Bb[:, :-1], X, T[:, 1:]], 1)
    hop = Hop()
    hop.lagg(A, rutnat(n, A.shape[1]), 0, A[..., :2] / 100, np.zeros(A.shape[:2]))
    return hop.objekt('innersula', mats, o.typ)


def bygg(handle, niva, material, extra_snore=()):
    """Bygger skon. material: dict del -> [Material,...]. niva: se UPPLOSNING ('glb' för webbmodellerna)."""
    spec = dict(SKOR[handle])
    o = Ovandel(spec)
    R = UPPLOSNING[niva]
    ut = {'ovandel': bygg_ovandel(o, R, material['ovandel']), 'foder': bygg_foder(o, R, material['foder'])}
    if o.m['plats']:
        ut['plos'] = bygg_plos(o, R, material['plos'])
        ut['hal'] = bygg_hal(o, R, material['hal'])
        ut['snoren'] = bygg_snoren(o, R, material['snoren'], extra_snore)
    ut['innersula'] = bygg_innersula(o, R, material['innersula'])
    ut['yttersula'] = bygg_yttersula(o, R, material['yttersula'])
    return ut, o
