"""Fotot i Matcha: byxorna och skorna i kontorsfotot, så att de går att byta färg på.

Ger ett foto per skofärg där byxorna är vita, och en bild som är svart där byxorna är och vit runt om.
Sidan lägger byxans färg ovanpå med multiply, så att vecken, ljuset och tyget i fotot är kvar.
Kanterna runt lädret och mot kavajen är dragna för hand. Kör: python bildverkstad/matcha.py
Kräver numpy, scipy och opencv-python-headless."""
import pathlib, cv2, numpy as np
from scipy import ndimage as nd

BILDER = pathlib.Path(__file__).resolve().parents[1] / "apps/webb/public/bilder"
X, Y, N = 3000, 300, 2000  # utsnittet i kontor.webp, 5120 punkter brett
hel = cv2.imread(str(BILDER / "kontor.webp"))
img = hel[Y:Y + N, X:X + N].copy()
h, w = img.shape[:2]
lab = cv2.cvtColor(img.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
L, a, b = cv2.split(lab)
C = np.hypot(a, b)
ljus = (((img / 255.0) ** 2.2) @ np.array([0.0722, 0.7152, 0.2126])).astype(np.float32)

# ---- Byxorna. Grovt runt benen, sedan letar GrabCut upp kanten. Mot kavajen är båda nästan svarta, så där gäller linjen här.
ben = np.zeros((h, w), np.uint8)
cv2.fillPoly(ben, [np.array([(x - X, y - Y) for x, y in [
    (3325, 760), (3330, 640), (3390, 560), (3480, 515), (3600, 487), (3780, 477), (3860, 470), (4000, 488), (4120, 510), (4200, 480), (4320, 452), (4440, 447),
    (4530, 455), (4600, 500), (4655, 560), (4685, 640), (4695, 720), (4735, 860), (4700, 885), (4520, 890), (4540, 1000), (4500, 1180), (4440, 1440), (4380, 1640),
    (4360, 1735), (4250, 1720), (4100, 1675), (4120, 1300), (4130, 900), (3700, 905), (3705, 1100), (3700, 1660), (3680, 1670), (3470, 1660), (3370, 1630), (3360, 1300), (3335, 900)]], np.int32)], 255)
grov = ((ben > 0) & (L < 36) & (b < 6) & ~((b < -14) & (L > 16))).astype(np.uint8)
gc = np.where(grov > 0, cv2.GC_PR_FGD, cv2.GC_BGD).astype(np.uint8)
gc[(cv2.dilate(grov, np.ones((9, 9), np.uint8)) > 0) & (grov == 0) & (ben > 0)] = cv2.GC_PR_BGD
gc[cv2.erode(grov, np.ones((15, 15), np.uint8)) > 0] = cv2.GC_FGD
cv2.grabCut(np.clip((img / 255.0) ** 0.55 * 255, 0, 255).astype(np.uint8), gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
m = ((gc == 1) | (gc == 3)).astype(np.uint8)
delar, _ = nd.label(m)
antal = np.bincount(delar.ravel()); antal[0] = 0
m = nd.binary_fill_holes(cv2.morphologyEx((delar == antal.argmax()).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))).astype(np.float32)
m = (cv2.GaussianBlur(m, (0, 0), 6) > 0.5).astype(np.uint8)
byxa = cv2.GaussianBlur(cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))).astype(np.float32), (0, 0), 1.2)
# Närmast kanten har punkterna väggens ljus i sig. De får ljuset en bit in på tyget.
inne = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))) > 0
vag = nd.distance_transform_edt(~inne, return_distances=False, return_indices=True)
tyg = cv2.bilateralFilter(ljus, 9, 0.004, 5) * 0.6 + ljus * 0.4
tyg = np.where(inne, tyg, cv2.GaussianBlur(tyg[tuple(vag)], (0, 0), 2))
q = tyg / np.percentile(tyg[m > 0], 96)
q = np.where(q > 0.7, 0.7 + 0.42 * np.tanh((q - 0.7) / 0.42), q)  # ljusaste delen planar ut mjukt i stället för att klippas
skugga = np.clip(0.27 + 0.73 * np.clip(q, 0, None) ** 0.42, 0, 1)[..., None]

# ---- Lädret på skorna. Punkterna är lästa i en trefaldig förstoring av var sko.
v=[(110,980),(150,1000),(200,1012),(260,1025),(330,1037),(420,1050),(520,1060),(630,1068),(780,1074),(880,1074),(980,1068),(1060,1058),(1130,1040),(1200,1013),(1270,980),(1330,955),(1380,940),(1450,922),(1530,903),(1620,885),(1700,870),(1780,852),(1850,832),(1910,808),(1955,780),
(1962,690),(1950,600),(1938,520),(1924,430),(1897,310),(1862,215),(1832,163),(1800,143),(1775,148),(1782,200),(1800,300),(1788,388),(1760,422),(1730,430),(1690,420),(1640,390),(1590,350),(1530,295),(1475,262),(1474,215),(1442,163),(1392,113),(1322,72),(1250,48),(1190,48),(1140,60),(1112,75),(1085,110),(1040,172),(1015,172),(930,265),(862,350),(793,440),(718,540),(642,620),(553,690),(463,740),(400,780),(320,820),(268,846),(198,871),(156,896),(121,928),(106,962)]
hh=[(103,1130),(150,1145),(240,1165),(320,1180),(400,1192),(520,1203),(640,1212),(760,1215),(880,1215),(960,1210),(1040,1198),(1120,1180),(1190,1155),(1240,1125),(1275,1085),(1300,1040),(1330,990),(1370,945),(1420,900),(1470,855),
(1481,800),(1480,720),(1467,650),(1442,590),(1441,532),(1449,526),(1442,470),(1427,400),(1396,335),(1392,372),(1365,434),(1320,388),(1270,335),(1210,278),(1192,233),(1152,172),(1102,127),(1042,91),(980,66),(900,51),(820,51),(750,71),(688,101),(646,146),(622,180),(585,212),(555,290),(524,400),(493,480),(453,560),(403,630),(374,700),(324,770),(264,848),(204,928),(154,988),(124,1038),(104,1090)]


def yta(p, x0, y0):
    u = np.zeros((h, w), np.uint8)
    cv2.fillPoly(u, [np.array([((s / 3 + x0 - X) * 16, (t / 3 + y0 - Y) * 16) for s, t in p]).round().astype(np.int32)], 255, cv2.LINE_AA, 4)
    return u


Z = np.maximum(yta(v, 3090, 1680), yta(hh, 3870, 1720)).astype(np.float32) / 255
nara = cv2.dilate(Z, np.ones((9, 9), np.uint8))
H = np.degrees(np.arctan2(b, a))
kvar = np.clip((C - 15) / 6, 0, 1) * np.clip((66 - H) / 6, 0, 1) * np.clip((58 - L) / 6, 0, 1) * (b > 8)  # en strimma läder utanför linjen
Z = np.maximum(Z, nara * kvar)
bla = np.maximum(np.clip((2.5 - b) / 6, 0, 1) * np.clip((C - 3) / 4, 0, 1), np.clip((-b - 1) / 3, 0, 1))  # snören, öljetter och strumpa
golv = (C < 15) & (L > 42) & (L < 84) & (Z > 0.2)
delar, _ = nd.label(golv)
storlek = np.bincount(delar.ravel())
ute = np.isin(delar, [u for u in np.unique(delar[(Z < 0.75) & golv]) if u and storlek[u] > 25]) & (nd.distance_transform_edt(Z > 0.5) < 14)
lader = cv2.GaussianBlur(Z * (1 - bla) * (1 - cv2.GaussianBlur(ute.astype(np.float32), (0, 0), 0.7)), (0, 0), 0.7)[..., None]
slat = cv2.bilateralFilter(ljus, 11, 0.02, 6)
yl = np.where(ljus < 0.05, slat * 0.85 + ljus * 0.15, ljus * 0.65 + slat * 0.35)
yl = np.clip(yl / np.percentile(yl[lader[..., 0] > 0.8], 82), 0, 5)
yl = np.where(yl > 0.8, 0.8 + 0.5 * np.tanh((yl - 0.8) / 0.9), yl)
glans = np.clip((L - 54) / 32, 0, 1)[..., None] * np.array([246, 248, 250], np.float32)

skor = {"omvag": None, "kvarter": ((224, 222, 216), 0.24, 0.05), "sent": ((44, 44, 48), 0.62, 0.42), "kaj": ((35, 49, 96), 0.55, 0.26)}


def spara(namn, bild, q=86):
    cv2.imwrite(str(BILDER / f"{namn}.webp"), np.clip(bild, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])


bas = {}
for namn, fargen in skor.items():
    ut = img.astype(np.float32)
    if fargen:
        rgb, gamma, blank = fargen
        ny = np.clip((yl ** gamma)[..., None] * np.array(rgb[::-1], np.float32) + glans * blank, 0, 246)
        ut = ut * (1 - lader) + ny * lader
    bas[namn] = ut * (1 - byxa[..., None]) + skugga * 255 * byxa[..., None]
    bred = hel.copy()
    bred[Y:Y + N, X:X + N] = np.clip(bas[namn], 0, 255)
    spara(f"matcha-{namn}", bred)
    spara(f"matcha-{namn}-telefon", bas[namn])
mask = np.repeat((1 - byxa[..., None]) * 255, 3, 2)
bred = np.full_like(hel, 255)
bred[Y:Y + N, X:X + N] = np.clip(mask, 0, 255)
spara("matcha-mask", bred, 90)
spara("matcha-mask-telefon", mask, 90)

# ---- Tygprovet: kypert som i byxorna. Fotot är för mörkt för att ge en bit tyg på nära håll, så den vävs här.
rng = np.random.default_rng(7)
ry, rx = np.indices((240, 336)).astype(np.float32)
trad = nd.gaussian_filter(rng.normal(size=(240, 336)), (0.8, 7)) * 0.9 + nd.gaussian_filter(rng.normal(size=(240, 336)), (7, 0.8)) * 0.9
kypert = np.sin((rx + ry * 1.15) * 2 * np.pi / 9 + nd.gaussian_filter(rng.normal(size=(240, 336)), 5) * 6)
fall = np.sin(rx / 336 * np.pi * 0.9 + 0.5) * 0.05 - ry / 240 * 0.05
spara("tyg", np.repeat(np.clip(0.9 + kypert * 0.045 + trad * 0.22 + fall, 0.6, 1)[..., None] * 255, 3, 2), 90)

# ---- Tre färdiga kombinationer till verktygslådan och till länkar som delas.
for i, (sko, rgb) in enumerate([("kaj", (214, 196, 166)), ("omvag", (40, 50, 79)), ("kvarter", (93, 100, 67))], 1):
    f = 1 - (1 - np.array(rgb[::-1], np.float32) / 255) * (1 - mask / 255)
    spara(f"matcha-{i}", (bas[sko] * f)[400:2000, 40:1400], 88)
