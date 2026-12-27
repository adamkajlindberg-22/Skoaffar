"""Gör ett kvadratiskt foto brett utan att tappa skärpan i mitten.

    python bredda.py <mapp med mastrar> <ut-namn>=<bred>+<bred i 4K>+<original>

Verktyget som ritar ut sidorna sänker upplösningen i hela bilden. Här passas originalet in igen där det
hör hemma, med en mjuk övergång på 230 punkter. Skriver <ut-namn>.png i 5120x2880.
"""
import sys
from pathlib import Path

import cv2
import numpy as np

W, H = 5120, 2880


def till(b):
    s = W / b.shape[1]
    c = cv2.resize(b, (W, max(H, round(b.shape[0] * s))), interpolation=cv2.INTER_LANCZOS4 if s > 1 else cv2.INTER_AREA)
    y = (c.shape[0] - H) // 2
    return c[y:y + H]


def passa(ref, rorlig):
    """Var i den breda bilden hör den andra bilden hemma?"""
    sift = cv2.SIFT_create(9000)
    (k1, d1), (k2, d2) = (sift.detectAndCompute(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY), None) for x in (ref, rorlig))
    m = [a for a, b in cv2.BFMatcher().knnMatch(d2, d1, k=2) if a.distance < .72 * b.distance]
    M, _ = cv2.findHomography(np.float32([k2[a.queryIdx].pt for a in m]), np.float32([k1[a.trainIdx].pt for a in m]), cv2.RANSAC, 2.5)
    return M


def gor(mapp, ut, bred, bred4k, original):
    rak, upp, o = till(cv2.imread(str(mapp / f"{bred}.png"))), till(cv2.imread(str(mapp / f"{bred4k}.png"))), cv2.imread(str(mapp / f"{original}.png"))
    s = H / o.shape[0]
    M = passa(rak, cv2.resize(o, None, fx=s, fy=s, interpolation=cv2.INTER_AREA))
    mitt = cv2.warpPerspective(o, M @ np.diag([s, s, 1]), (W, H), flags=cv2.INTER_AREA).astype(np.float32)
    tack = cv2.warpPerspective(np.full(o.shape[:2], 255, np.uint8), M @ np.diag([s, s, 1]), (W, H))
    upp = cv2.warpPerspective(upp, passa(rak, upp), (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
    kant = cv2.copyMakeBorder((tack > 250).astype(np.uint8), 200, 200, 0, 0, cv2.BORDER_REPLICATE)
    a = np.clip((cv2.distanceTransform(kant, cv2.DIST_L2, 5)[200:-200] - 8) / 230, 0, 1)[..., None]
    a = a * a * (3 - 2 * a)
    # Uppskalaren hittar på flisor av regnstänk. Hälften mjuk förstoring håller dem borta.
    sidor = upp * .45 + rak * .55
    band = (a[..., 0] > .05) & (a[..., 0] < .95)
    for i in range(3):
        sidor[..., i] *= mitt[..., i][band].mean() / sidor[..., i][band].mean()
    cv2.imwrite(str(mapp / f"{ut}.png"), np.clip(mitt * a + sidor * (1 - a), 0, 255).astype(np.uint8))


if __name__ == "__main__":
    for jobb in sys.argv[2:]:
        ut, _, resten = jobb.partition("=")
        gor(Path(sys.argv[1]), ut, *resten.split("+"))
        print(ut)
