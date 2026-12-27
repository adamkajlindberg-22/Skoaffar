"""Färgar om skon i ett foto. Används för exempelskorna, så att varje färg slipper ett eget foto.

Lädrets färg delas i två: ljuset som färgats av lädret och glansen som studsar på ytan.
Bara den första delen får ny färg. Glans, veck, sömmar och skuggor är fotots egna.
"""
import cv2
import numpy as np

# Lädrets egen färg i fullt ljus, linjärt.
LADER = {
    "vit": ((0.80, 0.78, 0.74), 0.62, 1.0),
    "svart": ((0.018, 0.018, 0.021), 0.9, 1.25),
    "marin": ((0.013, 0.022, 0.058), 0.95, 1.1),
    "konjak": ((0.30, 0.092, 0.028), 0.95, 1.0),
}

lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)


def mask_sneaker(b):
    """Konjaksfärgat läder med blå snören. Snören och sula lämnas som de är."""
    h = cv2.cvtColor(b, cv2.COLOR_RGB2HSV)
    varm = (((h[..., 0] < 17) | (h[..., 0] > 170)) & (h[..., 1] > 88)).astype(np.uint8)
    n, lapp, stat, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(varm, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), connectivity=4)
    storst = 1 + int(stat[1:, 4].argmax())
    _, topp, _, hojd, yta = stat[storst]
    # Skuggan under sulan kan också vara varm. Den ligger lägre än lädret och räknas bort.
    m = np.isin(lapp, [i for i in range(1, n) if stat[i, 4] > yta * .004 and stat[i, 1] < topp + hojd * .93]).astype(np.uint8)
    # Tunna kanter runt öljetter och snören hör också till lädret.
    m |= varm & cv2.dilate(m, np.ones((31, 31), np.uint8))
    # Fyll glansdagrarna, men inte snörena.
    fylld = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    kontur, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    hal = np.zeros_like(m)
    cv2.drawContours(hal, [k for k in kontur if cv2.contourArea(k) < b.shape[0] ** 2 * .02], -1, 1, -1)
    bla = ((h[..., 0] > 95) & (h[..., 0] < 132) & (h[..., 1] > 70)).astype(np.uint8)
    bla = cv2.dilate(bla, np.ones((3, 3), np.uint8))
    return ((fylld | hal | m) & (1 - bla)).astype(np.float32)


def mask_sok(b, ruta, saker=None):
    """Söker skons kant inom en ruta (x0, y0, x1, y1 i andelar)."""
    H, W = b.shape[:2]
    k = 1100 / W
    s = cv2.resize(b, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    h, w = s.shape[:2]
    m = np.full((h, w), cv2.GC_BGD, np.uint8)
    x0, y0, x1, y1 = (round(v * d) for v, d in zip(ruta, (w, h, w, h)))
    m[y0:y1, x0:x1] = cv2.GC_PR_FGD
    if saker is not None:
        f, bak = saker(s)
        inne = np.zeros((h, w), bool); inne[y0:y1, x0:x1] = True
        m[f & inne] = cv2.GC_FGD
        m[bak] = cv2.GC_BGD
    cv2.grabCut(cv2.cvtColor(s, cv2.COLOR_RGB2BGR), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 7, cv2.GC_INIT_WITH_MASK)
    f = ((m == 1) | (m == 3)).astype(np.uint8)
    f = cv2.morphologyEx(f, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return cv2.resize(f.astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1)


def farga(b, mask, farg, bas=None):
    mal, kontrast, glansvikt = LADER[farg]
    f = lin(b.astype(np.float32) / 255)
    bas = lin(np.array(bas, np.float32) / 255) if bas is not None else np.median(f[mask > .9], 0)
    # Glansen är ofärgad, så den syns som det som är för mycket i blått jämfört med lädret.
    kb = bas[2] / bas[0]
    glans = np.clip((f[..., 2] - kb * f[..., 0]) / (1 - kb), 0, None)
    ljus = np.clip(f[..., 0] - glans, 0, None) / bas[0]
    ljus = ljus ** kontrast
    ny = ljus[..., None] * np.array(mal, np.float32) + glans[..., None] * glansvikt
    if farg == "vit":
        ny = ny / (1 + np.clip(ny - .72, 0, None) * .9)
    m = cv2.GaussianBlur(mask, (0, 0), 1.1)[..., None]
    return np.clip(srgb(f * (1 - m) + ny * m) * 255, 0, 255).astype(np.uint8)
