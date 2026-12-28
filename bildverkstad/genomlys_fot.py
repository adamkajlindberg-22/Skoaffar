"""Lyfter ut foten ur sneakerns röntgenbild, så att den kan ställas i andra skor.

Skons sömmar suddas ut, och därefter räknas skelettet fram som ren täthet: bara benens egna övergångar räknas,
inte kanterna där lädret börjar och slutar. Foten går att vika vid tårna och vristen, som i en klack.
"""
import cv2
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import cg, LinearOperator

RUTA = (1870, 4930)          # samma utsnitt av mastern som omvag-rontgen
SKALA = 1400 / 1969          # konturerna nedan är ritade i en 1400 punkter bred bild
HORN = (382.5, 566.7)

UNDERBEN = [(196, -402), (398, -402), (398, 0), (404, 120), (420, 210), (444, 290), (436, 345), (405, 366), (350, 348), (300, 352), (245, 392), (208, 372), (199, 320), (208, 270), (216, 200), (206, 100), (200, 0)]
SPRANG = [(300, 346), (350, 341), (405, 358), (434, 402), (470, 398), (515, 420), (518, 470), (480, 508), (430, 560), (380, 570), (350, 530), (300, 505), (240, 495), (200, 480), (186, 445), (210, 412), (250, 380)]
HAL = [(56, 518), (130, 508), (200, 470), (250, 478), (310, 500), (345, 540), (390, 550), (474, 530), (472, 590), (454, 642), (442, 658), (380, 680), (300, 690), (240, 705), (208, 724), (192, 750), (140, 757), (78, 734), (41, 692), (26, 640), (41, 600), (46, 560)]
FRAM = [(466, 520), (486, 480), (522, 422), (560, 436), (602, 451), (613, 476), (650, 468), (692, 476), (744, 506), (764, 521), (803, 546), (853, 586), (922, 626), (1002, 641), (1037, 661), (1052, 668), (1102, 681), (1202, 704), (1218, 716), (1262, 726), (1332, 736), (1336, 766), (1302, 794), (1262, 799), (1222, 794), (1232, 812), (1190, 812), (1150, 806), (1110, 812), (1050, 822), (1000, 819), (900, 822), (878, 816), (818, 804), (758, 779), (678, 759), (558, 756), (521, 737), (521, 700), (556, 699), (500, 704), (451, 687), (451, 610), (456, 560)]
# Fotens hud runt om: vaden, hälen, fotsulan, tårna och vristen
HUD = [(-70, -402), (-56, -200), (-14, -20), (34, 160), (50, 300), (46, 400), (24, 500), (6, 580), (0, 650), (6, 720), (30, 776), (80, 800), (180, 806), (300, 800), (430, 796), (560, 800), (700, 812), (860, 828), (1000, 834), (1120, 832), (1260, 826), (1335, 816), (1362, 786), (1360, 748), (1330, 728), (1270, 712), (1180, 688), (1080, 654), (960, 612), (850, 566), (740, 512), (640, 456), (570, 404), (520, 340), (486, 230), (466, 90), (460, -80), (470, -240), (482, -402)]
SOMMAR = [([(60, 384), (105, 385), (135, 420), (162, 465), (192, 508), (230, 530), (290, 540), (350, 542), (410, 535), (470, 515), (520, 485), (560, 450), (600, 430)], 20), ([(262, 638), (340, 632), (400, 622), (450, 607), (500, 588), (560, 560), (610, 530), (650, 500), (685, 475)], 10),
          ([(0, 565), (80, 585), (150, 602), (170, 598), (195, 570), (235, 528)], 10), ([(0, 580), (80, 595), (150, 614), (180, 606), (238, 530)], 12), ([(0, 615), (25, 592), (45, 588), (160, 622), (185, 614), (245, 528)], 9),
          ([(185, 612), (250, 640), (310, 690), (360, 745), (405, 810)], 10), ([(262, 640), (320, 690), (375, 745), (425, 815)], 10), ([(580, 432), (700, 480), (850, 540), (1000, 590), (1150, 650), (1240, 685), (1262, 700), (1300, 760), (1315, 830)], 14), ([(1262, 700), (1310, 760), (1330, 830)], 12), ([(1262, 697), (1400, 705)], 14)]
TARNA = (1010, 790)          # framfotens led, där foten viks i en klack
VRISTEN = (330, 392)         # mitt i språngbenets rulle
SULAN = 812                  # fotsulans höjd under hälen
HALEN, TAN = 2, 1362         # fotens ytterpunkter


def _punkter(p, k):
    return np.round((np.array(p, np.float32) / SKALA + HORN) * k).astype(np.int32)


def _yta(form, polys, k):
    m = np.zeros(form, np.uint8)
    for p in polys:
        cv2.fillPoly(m, [_punkter(p, k)], 255)
    return m


def _los(g, stopp, m):
    """Hittar bilden vars övergångar är g:s, utom där stopp är satt. Utanför masken är den noll."""
    ix = -np.ones(m.shape, np.int64)
    n = int(m.sum())
    ix[m] = np.arange(n)
    b = np.zeros(n)
    rad, kol = [], []
    for ax in (0, 1):
        for h in (1, -1):
            gr = np.roll(ix, -h, ax)
            d = g - np.roll(g, -h, ax)
            d[stopp | np.roll(stopp, -h, ax) | ~np.roll(m, -h, ax)] = 0
            b += d[m]
            i, j = ix[m], gr[m]
            ok = j >= 0
            rad.append(i[ok]); kol.append(j[ok])
    rad, kol = np.concatenate(rad), np.concatenate(kol)
    A = coo_matrix((np.full(len(rad), -1.), (rad, kol)), (n, n)).tocsr()
    A.setdiag(4.)
    x, _ = cg(A, b, rtol=2e-4, maxiter=2500, M=LinearOperator((n, n), lambda v: v / 4))
    ut = np.zeros(m.shape, np.float32)
    ut[m] = x
    return ut


def lyft(master, k=.72):
    """(ben, hud, k): skelettets täthet 0 till 1 och hudens yta, i k gånger masterns storlek."""
    b = cv2.imread(str(master))[:, RUTA[0]:RUTA[1]]
    b = cv2.resize(b, None, fx=k, fy=k, interpolation=cv2.INTER_AREA).astype(np.float32).mean(2)
    s = np.zeros(b.shape, np.uint8)
    for p, w in SOMMAR:
        cv2.polylines(s, [_punkter(p, k)], False, 255, int(2 * w / SKALA * k))
    el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    topp = b - cv2.morphologyEx(cv2.GaussianBlur(b, (0, 0), .8), cv2.MORPH_OPEN, el(13))
    t = ((topp > 11) & (s > 0)).astype(np.uint8)
    t = cv2.dilate(cv2.morphologyEx(t, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)), el(5))
    ren = cv2.inpaint(np.clip(b, 0, 255).astype(np.uint8), t * 255, 7, cv2.INPAINT_TELEA).astype(np.float32)
    # lädrets och hälkappans kanter: där räknas ingen övergång alls
    kant = np.zeros(b.shape, np.uint8)
    for p, w in SOMMAR[:1] + SOMMAR[2:5]:
        cv2.polylines(kant, [_punkter(p, k)], False, 255, int(w * .8 / SKALA * k))
    m = _yta(b.shape, [UNDERBEN, SPRANG, HAL, FRAM], k) > 0
    # Undre halvan av skärpan räknas ändå med, annars blir benen släta där sömmarna gick
    ben = _los(ren, kant > 0, m)
    fin = ren - cv2.GaussianBlur(ren, (0, 0), 7)
    ben += np.where((kant > 0) & m, np.clip(fin, -14, 14), 0)
    hud = _yta(b.shape, [HUD], k).astype(np.float32) / 255
    return np.clip(ben, 0, None) / 190, hud, k


def plats(p, k):
    return (np.array(p, np.float32) / SKALA + HORN) * k


if __name__ == "__main__":
    import sys
    ben, hud, k = lyft(sys.argv[1])
    np.savez(sys.argv[2], ben=ben, hud=hud, k=k)
    cv2.imwrite(sys.argv[2] + ".png", np.clip(255 * (1 - np.exp(-(ben * 1.5 + hud * .22))), 0, 255).astype(np.uint8))
