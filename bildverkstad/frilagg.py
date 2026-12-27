"""Friställer skorna ur fotona, så att de kan stå på Skohyllans hyllplan.

Konturen är dragen för hand i andelar av bilden. Kanten finslipas sedan av bilden själv,
i ett smalt band runt linjen. Skuggan mot hyllan räknas ut ur skons form.
"""
import cv2
import numpy as np


def _punkter(text, x0, y0, skala, bredd):
    """Punkter avlästa i en uppförstorad ruta, omräknade till andelar av fotots bredd."""
    return np.array([[(x0 + float(a) / skala) / bredd, (y0 + float(b) / skala) / bredd] for a, b in (p.split(",") for p in text.split())])


SNEAKER = [_punkter("45,366 700,400 860,398 1060,346 1079,362 1078,396 1056,416 1004,433 930,447 800,458 600,460 200,458 42,444", 560, 304.5, 1.2245, 2000)]
KANGOR = [
    _punkter("95,868 97,815 124,800 121,760 165,711 235,687 335,624 420,560 455,500 480,440 514,330 512,165 585,135 600,117 720,117 805,117 808,91 890,91 892,150 886,260 890,330 880,400 800,600 700,740 610,830 600,880 560,906 420,928 300,922 200,908", 801, 242, 1.98413, 1800),
    _punkter("564,985 569,915 597,895 599,850 625,820 690,765 760,695 840,610 880,520 914,400 924,290 920,165 975,150 990,132 1100,134 1174,137 1177,107 1270,109 1273,144 1297,159 1291,260 1289,385 1311,450 1336,560 1340,650 1349,700 1349,800 1290,832 1264,832 1261,800 1201,862 1171,952 1100,1002 1000,1037 850,1042 700,1022 600,1003", 801, 242, 1.98413, 1800),
]
BALLERINA = [_punkter("199,520 206,420 234,310 261,240 284,204 320,194 380,199 520,259 700,344 830,409 950,459 1060,484 1130,480 1150,451 1190,447 1226,475 1231,500 1200,520 1290,530 1313,540 1300,556 1250,549 1330,594 1400,639 1446,690 1456,735 1400,771 1300,796 1150,813 1000,816 850,809 720,781 600,736 500,696 420,666 391,666 389,698 300,681 225,651 204,600", 900, 526, 3.96825, 1800)]


def kontur(b, linjer, band=.0035, utanfor=.03, plocka=None):
    """Mask med mjuk kant. `plocka` säger vilka färger som får följa med utanför linjen, som snören."""
    H, W = b.shape[:2]
    m = np.zeros((H, W), np.uint8)
    for p in linjer:
        cv2.fillPoly(m, [np.round(p * W).astype(np.int32)], 1)
    r = max(2, round(W * band))
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    inne, ute = cv2.erode(m, k), cv2.dilate(m, k)
    y, x = np.nonzero(cv2.dilate(m, np.ones((3, 3), np.uint8)))
    d = round(W * utanfor)
    ruta = np.s_[max(0, y.min() - d):y.max() + d, max(0, x.min() - d):x.max() + d]
    g = np.full((H, W), cv2.GC_BGD, np.uint8)
    g[ute > 0] = cv2.GC_PR_FGD
    if plocka is not None:
        # Bara skons övre del. Under den finns mossa och skuggor i samma färg.
        zon = np.zeros_like(g); zon[ruta] = 1; zon[round(y.min() + (y.max() - y.min()) * .55):] = 0
        g[(zon > 0) & plocka(b) & (ute == 0)] = cv2.GC_PR_FGD
        g[(zon > 0) & (g == cv2.GC_BGD)] = cv2.GC_PR_BGD
    g[inne > 0] = cv2.GC_FGD
    del_g = g[ruta].copy()
    s = min(1, 1500 / del_g.shape[1])
    lit = lambda a, t: cv2.resize(a, None, fx=s, fy=s, interpolation=t)
    gl = lit(del_g, cv2.INTER_NEAREST)
    cv2.grabCut(lit(cv2.cvtColor(b[ruta], cv2.COLOR_RGB2BGR), cv2.INTER_AREA), gl, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
    f = ((gl == 1) | (gl == 3)).astype(np.uint8)
    n, lapp, stat, _ = cv2.connectedComponentsWithStats(f)
    f = np.isin(lapp, [i for i in range(1, n) if stat[i, 4] > stat[1:, 4].max() * .05]).astype(np.uint8)
    f = cv2.morphologyEx(f, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    a = cv2.resize(cv2.GaussianBlur(f.astype(np.float32), (0, 0), 1.0), (del_g.shape[1], del_g.shape[0]), interpolation=cv2.INTER_CUBIC)
    ut = np.zeros((H, W), np.float32)
    ut[ruta] = np.clip((a - .35) / .5, 0, 1)  # lite innanför kanten, så att bakgrundens färg inte följer med
    return ut


def fristall(b, mask, bredd, mark=.10, skugga=.5):
    """Beskär till skon, lägger den på genomskinlig botten och målar skuggan där den står."""
    y, x = np.nonzero(mask > .5)
    x0, x1, y0, y1 = x.min(), x.max() + 1, y.min(), y.max() + 1
    k = bredd / (x1 - x0)
    sko = cv2.resize(b[y0:y1, x0:x1], None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC).astype(np.float32)
    a = cv2.resize(mask[y0:y1, x0:x1], (sko.shape[1], sko.shape[0]), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_LINEAR)
    h, w = a.shape
    kant, under = round(w * .12), round(w * mark)
    A = np.zeros((h + under + 8, w + 2 * kant), np.float32); A[8:8 + h, kant:kant + w] = a
    # Skuggan: skons nederkant tryckt mot hyllan, skarp närmast och mjukare utåt höger.
    fot = np.zeros_like(A)
    botten = np.array([np.nonzero(kol > .5)[0].max() if (kol > .5).any() else -1 for kol in A.T])
    for i, yb in enumerate(botten):
        if yb > A.shape[0] * .55:
            fot[max(0, yb - round(w * .012)):yb + round(w * .010), i] = 1
    nara = cv2.GaussianBlur(fot, (0, 0), w * .006)
    M = np.float32([[1, 0, w * .035], [0, 1, w * .006]])
    vid = cv2.GaussianBlur(cv2.warpAffine(cv2.dilate(fot, np.ones((round(w * .03), 3), np.uint8)), M, (fot.shape[1], fot.shape[0])), (0, 0), w * .024)
    s = np.clip(nara * .75 + vid * .62, 0, .86) * skugga / .5
    s = np.clip(s, 0, .9) * (1 - A)
    alfa = A + s
    farg = np.zeros((*A.shape, 3), np.float32) + np.array([24, 26, 40], np.float32)
    farg[8:8 + h, kant:kant + w] = np.where(a[..., None] > .02, sko, farg[8:8 + h, kant:kant + w])
    rgb = (farg * A[..., None] + np.array([24, 26, 40], np.float32) * s[..., None]) / np.maximum(alfa, 1e-3)[..., None]
    return np.concatenate([np.clip(rgb, 0, 255), (np.clip(alfa, 0, 1) * 255)[..., None]], -1).astype(np.uint8)
