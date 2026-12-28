"""Skornas konturer i fotona, avlästa för hand. Allt är i pixlar när fotot är 3840 brett.

Färgen på en exempelsko byts bara innanför lädrets kontur. Sökning på färg räckte inte: glansen vid snörhålen
blev kvar i den gamla färgen, och torrt gräs i samma ton som lädret färgades om. Nu bestämmer konturen,
och färgen avgör bara de sista pixlarna utanför linjen.
"""
import cv2
import numpy as np


def _p(text, x0=0, y0=0, k=1):
    """Punkter avlästa i en förstorad ruta: hörnet (x0, y0) och förstoringen k."""
    return np.array([[x0 + float(a) / k, y0 + float(b) / k] for a, b in (p.split(",") for p in text.split())])


VAGG = (1080, 640, 1.09)
HERO = (1500, 660, 1.04)
TRAPPA = (2150, 1380, 2.7)
SKOG = (1740, 560, 1.27)
SAL = (1970, 1130, 1.5)

SNEAKER_VAGG = [_p("""72,563 67,500 69,440 78,398 72,382 78,320 101,240 125,175 138,140 155,127 185,128 215,140 240,160 262,195 285,225 320,250 370,262 430,266 500,262
    560,250 620,225 665,203 676,200 675,165 685,110 705,60 718,48 735,52 790,80 845,105 875,108 890,120 930,110 955,148 985,170 1002,178 1040,200 1085,222 1130,245 1175,275
    1218,300 1262,322 1308,345 1350,365 1400,375 1445,390 1470,398 1490,405 1508,420 1560,430 1620,442 1680,455 1730,472 1770,495 1795,518 1806,530 1770,545 1700,562 1600,583
    1500,600 1380,612 1250,622 1100,627 960,624 840,612 700,603 560,596 400,588 250,580 150,572 90,566""", *VAGG)]
SNEAKER_HERO = [_p("""55,533 48,470 50,410 62,375 50,365 55,300 78,230 100,155 115,130 130,124 165,128 195,142 215,160 240,200 265,228 300,248 360,258 430,258 500,248 560,228 610,200
    622,195 620,150 628,110 645,75 662,64 690,70 740,92 780,106 800,100 830,105 860,122 900,143 960,165 1010,185 1060,208 1100,232 1150,262 1200,285 1240,293 1290,312 1330,332
    1380,352 1420,360 1460,370 1490,390 1550,398 1620,410 1680,422 1732,436 1773,460 1804,489 1760,502 1700,515 1600,535 1500,552 1400,563 1270,576 1140,583 1000,583 860,576
    700,567 550,560 400,555 250,548 130,541""", *HERO)]
# Paret i trappan. De två skorna går ihop till en yta.
SNEAKER_TRAPPA = [_p("""80,515 90,490 110,468 140,448 190,430 215,410 250,388 290,372 350,330 355,318 415,285 420,270 475,235 485,215 530,190 540,165 560,140 590,125 610,120 648,98
    672,118 675,135 690,120 715,90 750,68 780,62 815,68 850,95 880,130 890,165 895,182 930,165 960,130 990,95 1020,72 1060,62 1100,65 1125,78 1140,110 1152,155 1155,180 1185,143
    1207,155 1212,185 1235,140 1260,118 1300,106 1350,108 1390,130 1420,165 1445,190 1455,195 1480,180 1510,135 1540,112 1580,106 1630,110 1648,130 1670,190 1690,250 1708,310
    1722,380 1730,430 1733,470 1700,485 1640,505 1560,535 1480,563 1400,588 1330,608 1240,622 1150,629 1060,628 960,622 860,612 760,600 688,590 700,560 740,520 765,507 700,525
    620,543 560,551 480,551 380,547 280,541 180,531""", *TRAPPA)]
# Kängorna till randsömmen. Randen och sulan behåller sin egen färg.
KANGOR = [_p("""125,1040 122,1000 135,960 170,920 230,885 300,850 350,820 395,795 402,785 440,745 485,705 520,675 545,610 580,585 600,540 625,500 650,460 662,430 665,400 668,300
    658,180 668,148 690,133 750,122 765,103 830,100 890,103 1000,100 1060,102 1060,68 1075,64 1165,66 1183,80 1183,110 1178,130 1172,200 1165,330 1150,440 1130,520 1100,640 1060,800
    1000,880 940,915 880,960 830,1000 780,1040 700,1080 600,1105 520,1115 420,1110 320,1090 220,1068""", *SKOG),
    _p("""1215,180 1235,155 1290,145 1310,128 1370,121 1440,128 1500,130 1560,130 1562,95 1580,88 1690,92 1698,105 1697,140 1725,150 1732,165 1725,200 1722,300 1718,440 1728,520
    1740,580 1765,640 1785,710 1788,780 1780,835 1740,870 1700,920 1640,970 1600,1030 1570,1085 1540,1130 1490,1170 1420,1205 1330,1235 1240,1250 1130,1250 1020,1240 920,1225 840,1205
    775,1185 768,1150 772,1110 795,1065 835,1035 870,1000 900,965 940,930 975,895 1000,850 1040,800 1080,760 1130,700 1160,640 1180,590 1200,530 1215,460 1212,400 1222,300""", *SKOG)]
# Snörena i luften utanför kängorna. Där räknas bara det som är brunt, inte skogen bakom.
KANGOR_LUFT = [_p("520,690 520,560 570,380 620,300 670,285 672,440 610,560 550,650", *SKOG), _p("1140,300 1225,300 1225,600 1150,760 1030,800 1030,600", *SKOG)]
KANGOR_SNORE = _p("1690,930 1700,1000 1712,1060 1726,1105 1742,1148", *SKOG)
BALLERINA = [_p("""85,445 82,400 92,330 110,250 130,190 140,165 155,150 180,146 220,152 300,185 420,237 540,293 640,337 720,369 790,381 830,385 838,360 860,350 895,350 915,370 917,392
    895,402 890,408 960,410 985,412 988,430 970,438 935,432 990,459 1048,493 1085,530 1097,560 1097,575 1080,590 1040,600 960,615 880,626 780,628 680,625 580,615 500,600 430,570 350,530
    270,508 180,480 90,448""", *SAL),
    _p("""668,310 668,280 685,250 715,210 760,170 775,150 788,155 870,128 1000,110 1130,102 1240,95 1320,90 1420,86 1500,95 1532,98 1532,80 1557,76 1560,96 1640,110 1700,130 1750,165
    1775,210 1783,260 1775,250 1745,195 1700,155 1640,133 1560,122 1470,120 1380,128 1330,145 1280,180 1220,210 1150,228 1080,227 980,220 900,210 800,208 750,222 715,250 690,285 680,320""", *SAL)]
BALLERINA_HAL = [_p("""160,180 200,180 250,195 340,235 440,285 560,340 660,380 740,400 800,405 780,412 720,412 700,425 698,445 690,450 620,452 560,450 500,435 440,415 380,385 320,345 250,295
    200,245 165,200""", *SAL), _p("845,392 845,370 862,360 890,362 905,378 895,392", *SAL)]
# Hela skon med sula, för Skohyllan. Räfflorna i sulan hittar bilden själv.
SNEAKER_SULA = _p("""64,563 62,690 110,705 240,722 270,726 420,730 600,737 760,740 900,742 1130,747 1230,744 1300,738 1380,730 1450,721 1510,713 1560,705 1650,690 1750,668 1800,650 1835,625
    1840,600 1828,545 1806,530 1500,560 1100,590 500,560""", *VAGG)


def _fyll(form, linjer, skala):
    m = np.zeros(form, np.uint8)
    for l in linjer:
        cv2.fillPoly(m, [np.round(l * skala * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
    return m


steg = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))


def _hsv(b):
    h = cv2.cvtColor(cv2.GaussianBlur(b, (0, 0), .8).astype(np.float32) / 255, cv2.COLOR_RGB2HSV)
    return (h[..., 0] + 180) % 360 - 180, h[..., 1], h[..., 2]  # nyans -180 till 180, rött är 0


def konjak(b):
    n, s, v = _hsv(b)
    return np.maximum((np.abs(n - 14) < 26) * steg(s, .2, .32), steg(v, .22, .12))


def brunt(b):
    f = cv2.GaussianBlur(b, (0, 0), 1.2).astype(np.float32)
    return steg(f[..., 0] - f[..., 1], 1.5, 9)


def vinrott(b):
    n, s, v = _hsv(b)
    return steg(n, 17, 11) * steg(s, .12, .24)


def blatt(b):
    """Snören och öljetter. De har mer blått än rött, vilket lädret aldrig har."""
    f = b.astype(np.float32)
    return steg((f[..., 2] - f[..., 0]) / (f.max(-1) + 12), -.06, .08)


def lader(b, linjer, prov, bredd=3840, x0=0, y0=0, band=7, hal=(), snoren=False, luft=(), tamp=None):
    """Mask för lädret. (x0, y0) är rutans hörn när fotot är beskuret, i samma pixlar som konturen."""
    H, W = b.shape[:2]
    k = W / bredd
    flytta = lambda l: l - [x0, y0]
    m = _fyll((H, W), [flytta(l) for l in linjer], k)
    if hal:
        m &= 1 - _fyll((H, W), [flytta(l) for l in hal], k)
    r = max(2, round(band * k))
    e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    p = prov(b).astype(np.float32)
    # Innanför linjen räknas allt. En grå pixel av väggen blir nästan oförändrad av färgbytet, men en glömd orange syns.
    ut = np.where(m > 0, 1, np.where(cv2.dilate(m, e) > 0, p, 0)).astype(np.float32)
    if len(luft):
        ut = np.maximum(ut, _fyll((H, W), [flytta(l) for l in luft], k) * p)
    if tamp is not None:
        t = np.zeros((H, W), np.uint8)
        cv2.polylines(t, [np.round(flytta(tamp) * k * 16).astype(np.int32)], False, 1, round(26 * k), cv2.LINE_8, 4)
        ut = np.maximum(ut, t * p)
    if snoren:
        ut *= 1 - blatt(b)
    return ut


# Sulan under den främre ballerinan, och området kring rosetten där golvet syns mellan banden.
BALLERINA_SULA = _p("""86,440 87,490 110,512 180,540 238,550 243,522 300,531 380,560 440,591 520,621 620,639 720,647 830,646 930,636 1020,617 1075,600 1098,580 1090,560 900,600 700,600 500,570
    300,490""", *SAL)
BALLERINA_ROSETT = _p("830,386 838,350 925,350 925,400 995,404 995,436 965,440 930,427 900,418", *SAL)


def hel_ballerina(b):
    """Den främre ballerinan ur fotot av salen, med foder och sula."""
    H, W = b.shape[:2]
    k = W / 3840
    m = _fyll((H, W), [BALLERINA[0], BALLERINA_SULA, BALLERINA_HAL[0]], 1 * k)
    for l in (BALLERINA[0], BALLERINA_SULA, BALLERINA_HAL[0]):
        m |= _fyll((H, W), [l], k)
    zon = _fyll((H, W), [BALLERINA_ROSETT], k)
    m = np.where(zon > 0, (vinrott(b) > .45).astype(np.uint8), m)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return np.clip((cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6) - .5) / .45, 0, 1)


def hel_sneaker(b):
    """Hela sneakern ur väggfotot: läder, snören och sula. Räfflorna under sulan söks upp i ett smalt band."""
    H, W = b.shape[:2]
    k = W / 3840
    la = lader(b, SNEAKER_VAGG, konjak)
    # Vid kanten räcker inte linjen här: en ljus strimma av väggen skulle synas mot hyllans skugga.
    m = _fyll((H, W), SNEAKER_VAGG, k)
    e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(13 * k) + 1,) * 2)
    la = np.where(cv2.erode(m, e) > 0, 1, la * np.maximum(konjak(b), steg(_hsv(b)[2], .5, .4)))
    x0, y0, x1, y1 = (round(v * k) for v in (1780, 690, 2460, 1110))
    ruta = np.zeros((H, W), bool); ruta[y0:y1, x0:x1] = True
    sn = blatt(b) * ruta
    n, lapp, stat, _ = cv2.connectedComponentsWithStats((sn > .5).astype(np.uint8))
    sn[~np.isin(lapp, [i for i in range(1, n) if stat[i, 4] > 1500 * k * k])] = 0
    sula = _fyll((H, W), [SNEAKER_SULA], k)
    r = round(13 * k)
    e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    inne, ute = cv2.erode(sula, e), cv2.dilate(sula, e)
    y, x = np.nonzero(ute)
    d = round(50 * k)
    f = np.s_[y.min() - d:y.max() + d, x.min() - d:x.max() + d]
    g = np.full((H, W), cv2.GC_BGD, np.uint8)
    g[ute > 0] = cv2.GC_PR_FGD
    g[(inne > 0) | (la > .9)] = cv2.GC_FGD
    g = g[f].copy()
    cv2.grabCut(cv2.cvtColor(b[f], cv2.COLOR_RGB2BGR), g, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
    s = np.zeros((H, W), np.float32)
    s[f] = cv2.GaussianBlur(cv2.medianBlur(((g == 1) | (g == 3)).astype(np.uint8), 5).astype(np.float32), (0, 0), 1.2)
    hela = np.maximum(np.maximum(la, sn), s)
    fyllt = cv2.morphologyEx((hela > .5).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lapp, stat, _ = cv2.connectedComponentsWithStats(fyllt)
    fyllt = (lapp == 1 + int(stat[1:, 4].argmax())).astype(np.float32)
    # En halv pixel innanför kanten, så att väggens ljus inte följer med runt skon.
    return np.clip((cv2.GaussianBlur(fyllt, (0, 0), 1.3) - .5) / .45, 0, 1)
