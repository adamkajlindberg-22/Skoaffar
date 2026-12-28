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


SKUGGA = np.array([52, 43, 40], np.float32)  # samma varma ton som skuggorna i fotot av hyllan


def lappa(mask, storst=600):
    """Fyller små hål i konturen. De uppstår där en blänk i lädret är lika ljus som väggen."""
    n, lapp, stat, _ = cv2.connectedComponentsWithStats((mask <= .5).astype(np.uint8), connectivity=4)
    hal = np.isin(lapp, [i for i in range(1, n) if stat[i, 4] < storst])
    hal = cv2.dilate(hal.astype(np.uint8), np.ones((5, 5))) > 0
    return np.where(hal, 1, mask)


def fristall(b, mask, bredd, mark=.035, luft=.06):
    """Beskär till skon, ställer den på genomskinlig botten och målar skuggan där den står.

    Solen kommer uppifrån vänster. Tätt under sulan är det mörkt, och skuggan drar åt höger längs hyllplanet.
    """
    mask = lappa(mask)
    y, x = np.nonzero(mask > .5)
    x0, x1, y0, y1 = x.min(), x.max() + 1, y.min(), y.max() + 1
    k = bredd / (x1 - x0)
    sko = cv2.resize(b[y0:y1, x0:x1], None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC).astype(np.float32)
    a = cv2.resize(mask[y0:y1, x0:x1], (sko.shape[1], sko.shape[0]), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_LINEAR)
    h, w = a.shape
    kant, under = round(w * .12), round(w * mark)
    A = np.zeros((h + under + 8, w + 2 * kant), np.float32); A[8:8 + h, kant:kant + w] = a
    golv = 8 + h
    botten = np.array([np.nonzero(kol > .5)[0].max() if (kol > .5).any() else -1 for kol in A.T])
    # Springan mellan sulan och golvet, som under tån. Den blir ljusare ju högre upp sulan går.
    glipa = np.zeros_like(A)
    nara = np.nonzero(botten > golv - luft * w)[0]
    for i in nara:
        kvar = 1 - (golv - botten[i]) / (luft * w)
        anden = np.clip(min(i - nara[0], nara[-1] - i) / (w * .10), 0, 1)
        glipa[botten[i]:golv + round(w * .003), i] = kvar ** 1.3 * (.35 + .65 * anden)
    # Foten: en smal remsa längs sulans underkant, dragen åt höger dit solen kastar skuggan.
    fot = np.zeros_like(A)
    for i, yb in enumerate(botten):
        if yb > A.shape[0] * .55:
            fot[max(0, yb - round(w * .010)):yb + round(w * .007), i] = 1
    fot = np.maximum(fot, glipa)
    drag = np.zeros_like(A)
    for t in np.linspace(0, 1, 14):
        M = np.float32([[1, 0, w * .085 * t], [0, 1, -w * .006 * t]])
        drag = np.maximum(drag, cv2.warpAffine(fot, M, (A.shape[1], A.shape[0])) * (1 - t) ** 1.2)
    s = np.maximum(cv2.GaussianBlur(fot, (0, 0), w * .0032) * .84, cv2.GaussianBlur(drag, (0, 0), w * .011) * .55)
    # Skuggan tonar ut innan bilden tar slut.
    ner = np.clip((A.shape[0] - 1 - np.arange(A.shape[0])) / (w * .018), 0, 1)[:, None]
    s = s * ner * (1 - A)
    alfa = A + s
    farg = np.zeros((*A.shape, 3), np.float32) + SKUGGA
    farg[8:8 + h, kant:kant + w] = np.where(a[..., None] > .02, sko, farg[8:8 + h, kant:kant + w])
    rgb = (farg * A[..., None] + SKUGGA * s[..., None]) / np.maximum(alfa, 1e-3)[..., None]
    print(f"  luft under sulan {(A.shape[0] - golv) / A.shape[0]:.4f} av höjden, höjd mot bredd {A.shape[0] / A.shape[1]:.4f}")
    return np.concatenate([np.clip(rgb, 0, 255), (np.clip(alfa, 0, 1) * 255)[..., None]], -1).astype(np.uint8)
