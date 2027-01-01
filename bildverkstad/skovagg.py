"""Skoväggen: hela utbudet på en vägg, i ett foto.

    python skovagg.py <mapp med mastrar>

Mastern är `skovagg.png`. Här rättas den för hand: tre sneakers byts mot våra egna (två hade fått ett
riktigt märkes logga), stövelskaftet kortas så att det ryms under hyllan ovanför, och text och märken tas bort.
Skriver `skovagg-ren.png` och den stående `skovagg-hog.png` i samma mapp. Alla mått nedan är i en 1900 punkter bred bild.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

UT = Path(__file__).resolve().parent.parent / "apps/webb/public/bilder"
K = 5504 / 1900
rng = np.random.default_rng(3)

SIDA = 333                      # kortens sida
HYLLA = (345, 661, 976)         # hyllplanens höjd
# Skorna som har egna kort: mitten i sidled och vilket plan de står på
PLATS = {"alle": (384, 0), "station": (667, 0), "stig": (961, 0), "grus": (1265, 0), "pol": (1562, 0), "varv": (1268, 1),
         "foaje": (373, 2), "mote": (686, 2), "premiar": (978, 2), "brygga": (1266, 2), "sondag": (1556, 2),
         "ballerina": (1559, 1)}  # Torg från sidan. Bara till raden med sorter, där alla skor ses från sidan
# Till friläggningen: skons ram i väggens mått (vänster, topp, höger, botten)
RAM = {"alle": (255, 124, 498, 346.5), "station": (533, 186, 789, 347), "stig": (837, 189, 1086, 347), "grus": (1138, 230, 1392, 347), "pol": (1437, 120, 1677, 347),
       "varv": (1138, 543, 1396, 664.5), "foaje": (240, 880, 503, 978), "mote": (549, 867, 820, 977), "premiar": (858, 845, 1095, 977.5), "brygga": (1140, 879, 1390, 979), "sondag": (1427, 881, 1682, 979.5), "ballerina": (1430, 590, 1688, 664)}
# Vägg och skugga som liknar skon, i andelar av ramen. De måste pekas ut, annars följer de med.
VAGG = {
    "alle": [[(.60, .10), (1, .10), (1, .92), (.985, .92), (.985, .89), (.955, .86), (.90, .838), (.82, .838), (.77, .825), (.715, .79), (.665, .74), (.645, .64), (.62, .48)], [(.93, 1), (.96, .985), (.995, .97), (1, .97), (1, 1)]],
    "station": [[(.53, .06), (1, .06), (1, .64), (.80, .64), (.64, .54), (.55, .40)]],
    "pol": [[(.59, .06), (1, .06), (1, .73), (.80, .73), (.68, .66), (.60, .52)], [(.32, .97), (.36, .972), (.41, .985), (.45, 1), (.32, 1)]],
    "stig": [[(.60, .02), (1, .02), (1, .60), (.82, .60), (.72, .50), (.62, .32)], [(.86, .985), (.90, .965), (.95, .94), (.99, .915), (1, .90), (1, 1), (.85, 1)]],
    "brygga": [[(.86, 1), (.94, .92), (.99, .87), (1, .84), (1, 1)]],
    "sondag": [[(.86, 1), (.93, .925), (.99, .86), (1, .80), (1, 1)]],
    "premiar": [[(.14, 0), (1, 0), (1, .76), (.93, .70), (.82, .64), (.74, .60), (.58, .51), (.44, .36), (.31, .18)], [(.14, .62), (.18, .64), (.20, .67), (.27, .74), (.33, .82), (.39, .92), (.44, .985), (.44, 1), (.14, 1)], [(.76, .99), (.85, .965), (.93, .93), (.99, .895), (1, .90), (1, 1), (.74, 1)]],
}
# Delar av sulan som liknar väggen eller skuggan men hör till skon
SULA = {
    "stig": [[(.045, .86), (.13, .90), (.13, .93), (.045, .91)]],
    "brygga": [[(.01, .81), (.15, .89), (.40, .92), (.65, .94), (.85, .87), (.985, .79), (.98, .84), (.92, .90), (.80, .98), (.65, 1.005), (.40, .98), (.15, .935), (.02, .86)]],
    "sondag": [[(.02, .81), (.16, .89), (.40, .925), (.65, .95), (.85, .88), (.99, .77), (.985, .83), (.93, .89), (.80, .985), (.65, 1.01), (.40, .985), (.15, .945), (.03, .875)]],
}
# Formen på duken som skon ställs på, samma som `frimatt.ts`: höjd när bredden är 1984
FORM = {"lag": 693, "hel": 1088, "skaft": 1664}
FORMER = {"alle": "skaft", "pol": "skaft", "station": "hel", "stig": "hel", "grus": "hel", "varv": "hel", "premiar": "hel", "foaje": "lag", "mote": "lag", "brygga": "lag", "sondag": "lag", "ballerina": "lag"}
VARMT = np.array([1.012, 1.0, .945], np.float32)  # rött, grönt, blått: väggen får samma varma vita som i de andra fotona


def ruta(plats):
    """Kvadraten runt en sko, i masterns punkter: vänster, topp, sida."""
    x, rad = PLATS[plats] if isinstance(plats, str) else plats
    n = round(SIDA * K)
    return round(x * K - n / 2), round((HYLLA[rad] + 52) * K) - n, n


def px(*v):
    return [round(x * K) for x in v]


def suddig(b, s):
    return cv2.GaussianBlur(b, (0, 0), s)


def tom_hylla(b, x0, x1, y0, y1, fria, textur):
    """Bygger upp puts och hyllplan bakom en sko. Rad för rad tas tonen från det som är fritt på båda sidor."""
    X0, X1, Y0, Y1 = px(x0, x1, y0, y1)
    (a0, a1), (b0, b1) = [px(*f) for f in fria]
    v = np.percentile(b[Y0:Y1, a0:a1], 60, axis=1)
    h = np.percentile(b[Y0:Y1, b0:b1], 60, axis=1)
    t = np.linspace(0, 1, X1 - X0)[None, :, None]
    lag = v[:, None] * (1 - t) + h[:, None] * t
    tx, ty = px(*textur)
    bit = b[ty:round(541 * K), tx:tx + X1 - X0].astype(np.float32)
    bit = np.pad(bit, ((0, max(0, Y1 - Y0 - len(bit))), (0, 0), (0, 0)), mode="reflect")[:Y1 - Y0]
    ut = b.astype(np.float32).copy()
    ut[Y0:Y1, X0:X1] = lag + (bit - suddig(bit, 45)) * 1.0
    m = np.zeros(b.shape[:2], np.float32)
    m[Y0:Y1, X0:X1] = 1
    return ut, m


def lagg_in(b, sko, x, botten, bredd, ljus):
    """Ställer en av våra egna skor på hyllan. botten är där sulan möter putsen."""
    s = cv2.imread(str(UT / f"{sko}-fri.webp"), cv2.IMREAD_UNCHANGED).astype(np.float32)
    ys, xs = np.where(s[..., 3] > 190)  # bara skon, utan den mjuka skuggan runt om
    s = s[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    B = round(bredd * K)
    H = round(s.shape[0] * B / s.shape[1])
    s[..., :3] *= s[..., 3:] / 255
    s = cv2.resize(s, (B, H), interpolation=cv2.INTER_AREA)
    a = np.clip((s[..., 3:] / 255 - .5) / .5, 0, 1)  # bort med rester av den gamla skuggan
    farg = np.where(s[..., 3:] > 1, s[..., :3] / np.maximum(s[..., 3:] / 255, 1e-3), 0) * np.array(ljus, np.float32)
    X, Y = round(x * K), round(botten * K) - H
    ut = b.copy()
    # skuggan: tät under sulan, tunn och lång åt höger, som hos skorna bredvid
    sk = np.zeros(b.shape[:2], np.float32)
    y = round(botten * K)
    cv2.fillPoly(sk, [np.array([[X + 18, y - 14], [X + B - 60, y - 18], [X + B + 4, y - 23], [X + B + 4, y - 1], [X + B - 60, y + 3], [X + 40, y + 5]], np.int32)], .52)
    sk = suddig(sk, 4)
    tat = np.zeros_like(sk)
    cv2.line(tat, (X + 22, y - 2), (X + B - 150, y - 2), .55, 7)
    sk = np.maximum(sk, suddig(tat, 3))
    ut *= 1 - sk[..., None] * np.array([.62, .72, .78], np.float32)
    bit = ut[Y:Y + H, X:X + B]
    ut[Y:Y + H, X:X + B] = bit * (1 - a) + np.clip(farg, 0, 255) * a
    return ut


def kort_skaft(b):
    """Kortar stövelskaftet. Sömmen och lädret går lodrätt, så mitten kan tryckas ihop utan att det syns."""
    ner, topp = 222, 126                       # under ner är stöveln orörd, topp är nya överkanten
    ur = b.astype(np.float32)
    # stövelns kontur i originalet, uppifrån och ner
    v = np.array([(16, 303), (24, 302.5), (31, 268), (38, 258), (60, 258.5), (116, 264.6), (160, 271), (201, 277.6), (222, 281), (240, 282)], np.float32)
    h = np.array([(16, 322), (24, 324), (30, 350), (39, 387.6), (60, 386.6), (116, 383.6), (160, 380.4), (201, 377.4), (222, 376.4), (240, 376)], np.float32)
    # bakgrund: putsen, hyllkanten och taket hämtas från strax till höger
    X0, X1, Y1, Y2 = px(244, 424, 172, 150)
    fly = round(372 * K)
    bg = ur.copy()
    bit = ur[:Y1, X0 + fly:X1 + fly].copy()
    # samma ton som runt om: följ kanterna till vänster och höger
    kv = suddig(ur, 14)[:Y1, X0 - 8] - suddig(ur, 14)[:Y1, X0 + fly - 8]
    kh = suddig(ur, 14)[:Y1, X1 + 8] - suddig(ur, 14)[:Y1, X1 + fly + 8]
    t = np.linspace(0, 1, X1 - X0)[None, :, None]
    bit += np.clip(kv, -26, 26)[:, None] * (1 - t) + np.clip(kh, -26, 26)[:, None] * t
    kant = np.minimum(np.minimum(np.arange(X1 - X0), np.arange(X1 - X0)[::-1]) / 22, 1)[None, :, None].astype(np.float32)
    kant = kant * np.clip((Y1 - np.arange(Y1)) / (Y1 - Y2), 0, 1)[:, None, None]
    bg[:Y1, X0:X1] = bg[:Y1, X0:X1] * (1 - kant) + bit * kant
    # ny höjd -> gammal höjd
    ny = np.arange(0, round(ner * K)) / K
    flik = 78                                   # hit ner går öglan, den kläms bara lite
    m = topp + (flik - 16) * .72
    gammal = np.where(ny < m, 16 + (ny - topp) / .72, flik + (ny - m) * (ner - flik) / (ner - m))
    H, W = len(ny), b.shape[1]
    my = np.repeat((gammal * K).astype(np.float32)[:, None], W, 1)
    mx = np.repeat(np.arange(W, dtype=np.float32)[None], H, 0)
    vant = cv2.remap(ur, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    vk = np.interp(gammal, v[:, 0], v[:, 1]) * K
    hk = np.interp(gammal, h[:, 0], h[:, 1]) * K
    xs = np.arange(W)[None]
    mask = np.clip(np.minimum(xs - vk[:, None] - 2, hk[:, None] - 2 - xs) / 2.5 + .5, 0, 1) * (gammal >= 16)[:, None]
    mask = suddig(mask.astype(np.float32), 1.1)[..., None]
    ut = bg
    # skaftets skugga på bakväggen
    sk = suddig(np.roll(np.pad(mask[..., 0], ((14, 0), (0, 0)))[:H], 26, 1), 9)[..., None] * .16 * np.clip((H - np.arange(H)) / 160, 0, 1)[:, None, None]
    ut[:H] = (ut[:H] * (1 - sk * (1 - mask))) * (1 - mask) + vant * mask
    # rätt under ner: låt originalet ta vid
    return ut


def stada(b):
    # lilla märket på kängan
    x0, x1, y0, y1 = px(884, 914, 252, 274)
    bit = b[y0:y1, x0:x1]
    slat = cv2.medianBlur(np.clip(bit, 0, 255).astype(np.uint8), 31).astype(np.float32)
    m = np.zeros(bit.shape[:2], np.float32)
    cv2.ellipse(m, (round((899 - 884) * K), round((262.5 - 252) * K)), (round(9.6 * K), round(4.6 * K)), -12, 0, 360, 1, -1)
    m = suddig(m, 1.6)[..., None]
    b[y0:y1, x0:x1] = bit * (1 - m) + slat * m
    # röda rester på gummistöveln
    x0, x1, y0, y1 = px(1552, 1578, 112, 176)
    bit = b[y0:y1, x0:x1]
    m = suddig((bit[..., 2] - bit[..., 1] > 24).astype(np.float32), 3)
    m = np.clip(m * 2.5, 0, 1)[..., None]
    gra = cv2.blur(bit, (1, 41))
    gra[..., 2] = np.minimum(gra[..., 2], gra[..., 1])
    b[y0:y1, x0:x1] = bit * (1 - m) + gra * m
    return b


# Den stående väggen för telefonen: fyra hyllor ur samma foto, tre skor på varje. En bit är (hyllplan, från, till, bredd).
# Bredden är en annan än till − från bara för tomma bitar längst till vänster, som får dras ut lite.
HOG_B, HOG_TOPP, HOG_MITT = 1066, 30, 27
VANSTER, HOGER = 120, 1775
HOGA = [
    [(0, VANSTER, 527, 407), (0, 816, 1112, 296), (0, 1412, HOGER, 363)],
    [(1, VANSTER, 820, 700), (1, 1124, 1407, 283), (1, 1692, HOGER, 83)],
    [(2, VANSTER, 1103, 983), (2, 1692, HOGER, 83)],
    [(2, VANSTER, 228, 120), (1, 1404, 1693, 289), (2, 1118, HOGER, 657)],
]


def skarv(v, h, axel=1, langd=70, mjuk=5, ton=True):
    """Fogar två bitar som har `mjuk` för mycket åt varandra. Tonen jämnas ut på båda sidor, så att skarven inte syns."""
    if axel == 0:
        return skarv(v.swapaxes(0, 1), h.swapaxes(0, 1), 1, langd, mjuk, ton).swapaxes(0, 1)
    m = round(mjuk * K) * 2
    if ton:
        n = round(8 * K)
        skillnad = cv2.GaussianBlur((v[:, -n:].mean(1) - h[:, :n].mean(1)).reshape(-1, 1, 3), (1, 2 * round(6 * K) + 1), 0)
        for bit, tecken in ((v, -1), (h, 1)):
            d = min(round(langd * K), bit.shape[1])
            t = (np.linspace(0, 1, d) if tecken < 0 else np.linspace(1, 0, d))[None, :, None] ** 1.5
            del_ = np.s_[:, -d:] if tecken < 0 else np.s_[:, :d]
            bit[del_] += skillnad * t * tecken / 2
    t = np.linspace(0, 1, m)[None, :, None]
    t = t * t * (3 - 2 * t)
    return np.concatenate([v[:, :-m], v[:, -m:] * (1 - t) + h[:, :m] * t, h[:, m:]], 1)


def ballerinan(b):
    """Ballerinan står längst till höger på sin hylla, intill hörnet. På den stående väggen står den till vänster, så putsen runt den tas från andra delar av fotot."""
    x0, x1, f, g, ner = 1396, 1700, 5, HYLLA[1], HYLLA[2] - HYLLA[1]
    bredd = px(x1 - x0)[0]

    def bit(a, y0, y1):
        X, Y0, Y1 = px(a, y0, y1)
        return b[Y0:Y1, X:X + bredd].copy()
    mitt = bit(x0, g - 102 - f, g + 17 + f)
    # hörnet bort: samma solremsa, hämtad från den fria putsen mellan löpskon och ballerinan
    n, h0 = px(36, 77)
    lapp = bit(1404, g - 102 - f, g - 30)[:h0, :n]
    lapp += cv2.GaussianBlur((mitt[:h0, bredd - n - 24:bredd - n].mean(1) - lapp[:, :24].mean(1)).reshape(-1, 1, 3), (1, 61), 0)
    m = np.zeros(mitt.shape[:2], np.float32)
    m[:h0 - 20, bredd - n + 20:] = 1
    m = suddig(m, 7)[:h0, bredd - n:, None]
    mitt[:h0, bredd - n:] = mitt[:h0, bredd - n:] * (1 - m) + lapp * m
    # det här hyllplanet är sex punkter högre än det nedersta
    over = cv2.resize(bit(829, 354, g - 102 + f), (bredd, px(g - 102 + f - 360)[0]), interpolation=cv2.INTER_AREA)
    # tonen strax ovanför solremsan ska vara densamma som högre upp, annars syns ett band
    n = px(22)[0]
    skillnad = suddig(over[-n:].mean(0, keepdims=True) - mitt[8:8 + n].mean(0, keepdims=True), 60)
    mitt[:px(32)[0]] += skillnad * np.clip(np.linspace(6, 0, px(32)[0]), 0, 1)[:, None, None]
    ruta = skarv(over, mitt, axel=0, langd=12, mjuk=f)
    ruta = skarv(ruta, bit(532, g + ner + 17 - f, 1058), axel=0, langd=12, mjuk=f)
    # Vänster vägg skuggar putsen snett ner åt höger, som bakom de andra skorna längst till vänster
    h, w = ruta.shape[:2]
    topp, golv = g - 360 - 72, g - 360 - 14
    lag, sol = [np.median(ruta[px(topp + a)[0]:px(topp + c)[0], px(212)[0]:px(262)[0]], axis=(0, 1)) for a, c in ((-16, -8), (8, 16))]
    skugga = np.zeros((h, w), np.float32)
    cv2.fillPoly(skugga, [np.array([px(-20, topp - 20), px(186, topp - 20), px(198, topp), px(238, golv), px(-20, golv)], np.int32)], 1)
    puts = np.clip((ruta.min(2) - 105) / 30, 0, 1) * np.clip((ruta.mean(2) - lag.mean() - 2) / (sol.mean() - lag.mean() - 6), 0, 1)
    return ruta * (1 - (suddig(skugga, 2.4 * K) * suddig(puts, 1.5))[..., None] * (1 - lag / sol))


def hog(b):
    """Alla sorter på en stående vägg. Inget är tecknat: varje bit är klippt ur fotot."""
    f = 5
    hyllor = []
    for nr, bitar in enumerate(HOGA):
        rad = None
        sist = nr == len(HOGA) - 1
        if sist:
            ny = ballerinan(b)
            b1 = b.copy()
            b1[px(360)[0]:px(360)[0] + len(ny), px(1396)[0]:px(1396)[0] + ny.shape[1]] = ny
        for i, (plan, x0, x1, bredd) in enumerate(bitar):
            topp, botten = (HYLLA[plan] - HYLLA[0] + HOG_TOPP if plan == 0 else HYLLA[plan - 1] + HOG_MITT), HYLLA[plan] + HOG_MITT
            if sist:
                botten = 1050 - (HYLLA[2] - HYLLA[plan])
            f0, f1 = (f if i else 0), (f if i < len(bitar) - 1 else 0)
            X0, X1, Y0, Y1 = px(x0 - f0, x1 + f1, topp - f, botten + f)
            bit = (b1 if sist and plan == 1 else b)[Y0:Y1, X0:X1].copy()
            B = round((bredd + f0 + f1) * K)
            if abs(B - bit.shape[1]) > 2:
                bit = cv2.resize(bit, (B, bit.shape[0]), interpolation=cv2.INTER_CUBIC)
            if rad is None:
                rad = bit
                continue
            n = min(rad.shape[0], bit.shape[0])
            rad = skarv(rad[:n], bit[:n], mjuk=f, langd=30 if x0 == 1692 else 70, ton=x0 != 1692)
        hyllor.append(rad[:, :round(HOG_B * K) - 2])
    ut = hyllor[0]
    for h in hyllor[1:]:
        ut = skarv(ut, h, axel=0, langd=18, mjuk=f)
    return ut


def main(mapp):
    b = cv2.imread(str(mapp / "skovagg.png")).astype(np.float32)
    # tre sneakers ut, tre egna in
    platser = [("kvarter", 242, 506, (236, 247), (520, 540)), ("omvag", 538, 809, (520, 536), (816, 834)), ("kaj", 836, 1096, (816, 834), (1112, 1134))]
    ren = b.copy()
    for _, x0, x1, *fria in platser:
        lager, m = tom_hylla(b, x0, x1, 536, 666, fria, (x0 + (0 if x0 > 300 else 60), 425))
        m = cv2.GaussianBlur(m, (0, 0), 18, sigmaY=6)[..., None]
        ren = ren * (1 - m) + lager * m
    for (sko, x0, *_), x, ljus in zip(platser, (256, 554, 846), ((1.035, 1.0, 1.03), (.99, .98, 1.02), (.93, .93, .95))):
        ren = lagg_in(ren, sko, x, 661.5, 250, ljus)
    ren = stada(kort_skaft(ren))
    ren += rng.normal(0, .8, ren.shape[:2])[..., None]
    cv2.imwrite(str(mapp / "skovagg-ren.png"), np.clip(ren, 0, 255).astype(np.uint8))
    cv2.imwrite(str(mapp / "skovagg-hog.png"), np.clip(hog(np.clip(ren, 0, 255)), 0, 255).astype(np.uint8))


if __name__ == "__main__":
    main(Path(sys.argv[1]))



def sko_mask(kort, namn):
    """Skons kontur i det kvadratiska kortet (BGR), med mjuk kant."""
    x, y, n = ruta(namn)
    k = kort.shape[0] / n
    r = [(v * K - o) * k for v, o in zip(RAM[namn], (x, y, x, y))]
    s = .5
    lit = cv2.resize(kort, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    v, t, h, b = (max(0, int(a * s)) for a in r)
    g = np.full(lit.shape[:2], cv2.GC_BGD, np.uint8)
    g[t:b, v:h] = cv2.GC_PR_FGD
    for linje in VAGG.get(namn, []):
        cv2.fillPoly(g, [np.array([(v + a * (h - v), t + c * (b - t)) for a, c in linje], np.int32)], cv2.GC_BGD)
    for linje in SULA.get(namn, []):
        cv2.fillPoly(g, [np.array([(v + a * (h - v), t + c * (b - t)) for a, c in linje], np.int32)], cv2.GC_FGD)
    d = 60  # bara skon och lite runt den, det räcker för färgerna och går fort
    ut = np.s_[max(0, t - d):b + d, max(0, v - d):h + d]
    gd = g[ut].copy()
    cv2.grabCut(lit[ut], gd, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    f = ((gd == 1) | (gd == 3)).astype(np.uint8)
    f = cv2.morphologyEx(f, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    _, lapp, stat, _ = cv2.connectedComponentsWithStats(f)
    f = (lapp == 1 + stat[1:, 4].argmax()).astype(np.float32)
    hel = np.zeros(lit.shape[:2], np.float32); hel[ut] = f
    a = cv2.resize(cv2.GaussianBlur(hel, (0, 0), 1.0), kort.shape[1::-1], interpolation=cv2.INTER_CUBIC)
    return np.clip((a - .38) / .5, 0, 1)


def duk(fri, form, fot=56):
    """Ställer en friställd sko mitt på en duk med formens mått, med golvet på samma höjd som de andra."""
    H, W = FORM[form], 1984
    ut = np.zeros((H, W, 4), np.uint8)
    h, w = fri.shape[:2]
    if h > H or w > W:
        raise SystemExit(f"för stor för {form}: {w} x {h}")
    x = (W - w) // 2
    ut[H - h:, x:x + w] = fri
    return ut
