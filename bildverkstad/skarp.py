"""Lägger fotots skärpa i en film där kameran står still.

    python skarp.py <mapp med mastrar> <ut-namn>=<film>+<foto> [...]

En film i 4K har aldrig lika mycket skärpa som fotot den gjordes av. När kameran står still går det att
räkna ut vad som inte rör sig, och där hämta de fina detaljerna ur fotot. Regn, damm, snören och ljus som
rör sig lämnas orörda. Det som bara finns i fotot, som en droppe mitt i luften, tas inte med.

Skriver <ut-namn>.mp4 i samma mapp. Kör sedan loop.py på den.
"""
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

FIN = 3.2  # punkter: allt finare än så hämtas från fotot


def rutor(fil):
    c = cv2.VideoCapture(str(fil))
    while True:
        ok, f = c.read()
        if not ok:
            return
        yield f


def steg(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def passa(ref, foto):
    """Lägger fotot exakt på filmen. Säger också hur många punkter fel det blev."""
    h, w = ref.shape[:2]
    s = max(w / foto.shape[1], h / foto.shape[0])
    foto = cv2.resize(foto, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LANCZOS4)
    k = 1600 / w
    g1, g2 = (cv2.cvtColor(cv2.resize(x, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for x in (ref, foto))
    sift = cv2.SIFT_create(8000)
    (k1, d1), (k2, d2) = sift.detectAndCompute(g1, None), sift.detectAndCompute(g2, None)
    m = [a for a, b in cv2.BFMatcher().knnMatch(d2, d1, k=2) if a.distance < .72 * b.distance]
    p, q = np.float32([k2[a.queryIdx].pt for a in m]) / k, np.float32([k1[a.trainIdx].pt for a in m]) / k
    M, inne = cv2.findHomography(p, q, cv2.RANSAC, 2.5)
    inne = inne.ravel() == 1
    fel = np.linalg.norm(cv2.perspectiveTransform(p[inne][None], M)[0] - q[inne], axis=1)
    return cv2.warpPerspective(foto, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), int(inne.sum()), float(np.median(fel))


def gor(mapp, ut, film, foto):
    fil = mapp / f"{film}.mp4"
    alla = int(cv2.VideoCapture(str(fil)).get(cv2.CAP_PROP_FRAME_COUNT))
    prov = np.stack([f for i, f in enumerate(rutor(fil)) if i % max(1, alla // 25) == 0])
    mitt = np.concatenate([np.median(prov[:, y:y + 180], axis=0) for y in range(0, prov.shape[1], 180)]).astype(np.uint8)
    lugn = [cv2.GaussianBlur(cv2.cvtColor(p, cv2.COLOR_BGR2GRAY), (0, 0), 2).astype(np.float32) for p in prov]
    ror = np.percentile(np.abs(np.stack(lugn) - np.median(lugn, axis=0)), 85, axis=0)
    del prov, lugn
    bild, punkter, fel = passa(mitt, cv2.imread(str(mapp / f"{foto}.png")))
    a, b = mitt.astype(np.float32), bild.astype(np.float32)
    fina = lambda x: x - cv2.GaussianBlur(x, (0, 0), FIN)
    skillnad = np.abs(cv2.GaussianBlur(a, (0, 0), 3) - cv2.GaussianBlur(b, (0, 0), 3)).max(axis=2)
    lokal = np.abs(skillnad - cv2.GaussianBlur(skillnad, (0, 0), 40))
    vikt = (1 - steg(ror, 3, 9)) * (1 - steg(lokal, 10, 24))
    vikt = cv2.GaussianBlur(cv2.erode(vikt.astype(np.float32), np.ones((5, 5), np.uint8)), (0, 0), 5)[..., None]
    # I mörkret får bara svaga detaljer med. Annars fastnar fotots dammkorn som vita prickar.
    tak = (6 + 42 * steg(cv2.GaussianBlur(a.max(axis=2), (0, 0), 12), 45, 100))[..., None]
    lagg = np.clip((fina(b) - fina(a)) * vikt, -tak, tak)
    h, w = a.shape[:2]
    kod = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", "24", "-i", "-", "-i", str(fil),
                            "-map", "0:v", "-map", "1:a?", "-c:a", "copy", "-c:v", "libx264", "-preset", "ultrafast", "-qp", "10", "-pix_fmt", "yuv420p",
                            "-vf", "scale=out_color_matrix=bt709", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(mapp / f"{ut}.mp4")], stdin=subprocess.PIPE)
    liten = lambda x: cv2.GaussianBlur(cv2.resize(x, (w // 4, h // 4), interpolation=cv2.INTER_AREA), (0, 0), 1.5).astype(np.float32)
    vila = liten(mitt)
    for f in rutor(fil):
        # Det som just nu skiljer sig från viloläget, som ett blad som vänds, får inga detaljer från fotot.
        nu = 1 - steg(np.abs(liten(f) - vila).max(axis=2), 9, 22)
        nu = cv2.resize(cv2.GaussianBlur(cv2.erode(nu.astype(np.float32), np.ones((5, 5), np.uint8)), (0, 0), 2), (w, h))[..., None]
        kod.stdin.write(np.clip(f + lagg * nu, 0, 255).astype(np.uint8).tobytes())
    kod.stdin.close()
    kod.wait()
    skarpa = lambda x: float(cv2.Laplacian(cv2.cvtColor(np.clip(x, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY), cv2.CV_64F).std())
    return f"{ut}: {w}x{h}, {punkter} punkter, {fel:.1f} punkters fel, {vikt.mean() * 100:.0f} % av ytan, skärpa {skarpa(a):.1f} blev {skarpa(a + lagg):.1f} (fotot {skarpa(b):.1f})"


if __name__ == "__main__":
    mapp = Path(sys.argv[1])
    for jobb in sys.argv[2:]:
        ut, _, resten = jobb.partition("=")
        film, _, foto = resten.partition("+")
        print(gor(mapp, ut, film, foto), flush=True)
