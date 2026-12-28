"""Genomlyser skorna på skoväggen. Röntgenbilden får exakt samma plats som fotot, så att lampan kan dras över skon.

    python genomlys.py <mapp med mastrar> [sko…]

Kräver scipy. Skons yttre kontur kommer ur fotot (se `skovagg.py`). Skalet, sulan, klacken, sömmarna och metallen läggs på som
täthet: ju mer material strålen går igenom, desto ljusare. Foten är den ur sneakerns röntgenbild (se `genomlys_fot.py`), vikt vid
tårna och vristen efter skons klack. Alla punkter är avlästa i ett rutnät där kortets sida är 1000. `rut` räknar om höjden.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.interpolate import splev, splprep

import genomlys_fot as F
import skovagg as V

N = 2048
E = N / 1000
rng = np.random.default_rng(7)

# rut: rutnätets nolla och skala i höjdled. fot: hälens bakkant, fotens längd, höjden under hälen och under framfoten, tårnas lutning
# sula: sulans överkant. skal: (grundtäthet, kantens styrka, lädrets tjocklek i punkter)
SKOR = {
    "alle": dict(
        rut=(0, 1), luft=[(381, 813), (420, 819), (460, 833), (505, 849)], fot=(187, 598, 776, 816, 5), skal=(.10, .055, 13),
        sula=[(160, 777), (230, 782), (300, 788), (340, 795), (400, 805), (450, 815), (500, 822), (560, 824), (640, 822), (700, 818), (760, 808), (800, 800), (850, 793)],
        material="lader", klack=[(165, 802), (381, 812), (381, 850), (165, 850)], spik=(190, 360, 5), fjader=[(330, 800), (400, 811), (470, 824), (540, 830)],
        band=[([(258, 186), (318, 186), (319, 322), (302, 335), (275, 335), (258, 322)], .16)],
        sommar=[("rak", [(265, 196), (265, 318), (278, 329), (300, 329), (312, 318), (312, 196)]), ("enkel", [(264, 305), (313, 305)]),
                ("dubbel", [(290, 338), (298, 400), (308, 460), (314, 520), (312, 580), (318, 650), (320, 700), (325, 760), (332, 788)]),
                ("dubbel", [(200, 545), (203, 600), (230, 620), (280, 640), (320, 655), (380, 665), (410, 667), (440, 655), (452, 630), (447, 600), (440, 560), (443, 530), (460, 517), (478, 516)]),
                ("enkel", [(128, 246), (160, 232), (254, 220)]), ("enkel", [(322, 222), (420, 231), (506, 249)])]),
    "station": dict(
        rut=(330, .848), luft=[(375, 904), (430, 915), (480, 929), (520, 942)], fot=(152, 640, 842, 890, 5), skal=(.10, .055, 13),
        sula=[(128, 851), (180, 853), (250, 856), (330, 862), (400, 872), (450, 884), (500, 895), (540, 900), (600, 900), (650, 897), (720, 888), (800, 872), (865, 860)],
        material="lader", klack=[(130, 885), (375, 900), (375, 950), (130, 950)], spik=(160, 352, 6), fjader=[(330, 868), (400, 880), (470, 896), (540, 906)],
        resar=[(240, 480), (300, 475), (380, 472), (383, 560), (392, 640), (398, 700), (388, 735), (360, 755), (320, 752), (290, 735), (270, 690), (258, 600), (248, 520)],
        sommar=[("dubbel", [(222, 466), (236, 520), (243, 620), (252, 700), (266, 740), (300, 758), (345, 766), (390, 757), (404, 720), (400, 650), (389, 570), (384, 500), (392, 466), (412, 446)]),
                ("enkel", [(192, 458), (198, 560), (187, 640), (174, 720), (168, 800), (170, 850)]), ("dubbel", [(333, 766), (335, 820), (340, 862)])]),
    "pol": dict(
        rut=(0, 1), fot=(170, 616, 764, 803, 5), skal=(.17, .075, 17),
        sula=[(133, 792), (162, 776), (196, 770), (293, 773), (397, 776), (432, 783), (481, 796), (537, 806), (606, 813), (676, 809), (745, 797), (815, 783), (856, 774)],
        material="gummi", klack=[(147, 797), (352, 801), (352, 863), (147, 863)], halrum=[(186, 806, 60, 26), (262, 807, 60, 26)],
        band=[([(222, 294), (240, 272), (262, 266), (432, 268), (432, 312), (250, 314)], .15), ([(410, 266), (425, 250), (472, 252), (490, 270), (495, 300), (485, 334), (440, 342), (430, 320)], .1)],
        list=[(140, 730), (293, 735), (397, 744), (481, 758), (571, 772), (676, 774), (745, 763), (815, 740), (856, 730)], rand=[(120, 222), (150, 206), (300, 198), (480, 196), (540, 198)],
        spannen=[([(335, 259), (370, 259), (370, 318), (335, 318)], 9)], stift=[[(352, 259), (352, 318)]], nitar=[(457, 293, 9)],
        sommar=[("kant", [(168, 420), (196, 446), (220, 502), (229, 557), (224, 613), (206, 669), (196, 724), (194, 759)]), ("kant", [(229, 582), (293, 591), (377, 597), (418, 589), (436, 557), (457, 495), (477, 446), (502, 401)]), ("kant", [(199, 619), (279, 619), (349, 630), (380, 658), (392, 697), (391, 738), (380, 770)]), ("kant", [(498, 603), (471, 676), (446, 731), (436, 770)]), ("kant", [(523, 620), (498, 690), (481, 752), (477, 787)]),
                ("enkel", [(140, 192), (250, 186), (400, 184), (524, 192)])]),
    "stig": dict(
        rut=(340, .825), fot=(160, 628, 806, 858, 6), skal=(.12, .055, 16),
        sula=[(120, 800), (170, 810), (230, 828), (300, 840), (350, 836), (400, 828), (450, 830), (500, 845), (560, 870), (610, 876), (680, 874), (750, 868), (815, 848), (850, 806), (880, 800)],
        material="skum", yttersula=[(120, 838), (170, 880), (220, 915), (300, 920), (350, 905), (400, 875), (440, 878), (500, 900), (550, 915), (620, 912), (700, 905), (780, 890), (835, 850), (852, 812), (880, 800)], fjader=[(330, 822), (400, 820), (470, 838), (540, 862)],
        band=[([(178, 520), (230, 470), (300, 440), (360, 434), (420, 440), (440, 455), (360, 460), (345, 480), (350, 530), (300, 545), (250, 575), (180, 602)], .08), ([(165, 632), (212, 636), (190, 690), (165, 760), (160, 806), (150, 806)], .22)],
        kedja=[(412, 488, 12), (430, 565, 12), (424, 655, 11), (430, 684, 11), (505, 700, 11), (565, 735, 11), (620, 765, 10), (678, 778, 10)],
        snoren=[[(412, 488), (455, 498), (500, 560)], [(430, 565), (480, 572), (522, 602)], [(428, 670), (500, 664), (545, 640)], [(505, 700), (540, 690), (578, 662)], [(565, 735), (590, 712), (627, 704)], [(620, 765), (642, 746), (672, 742)], [(678, 778), (695, 762), (712, 760)],
                [(500, 560), (535, 590), (548, 640), (525, 690), (505, 700)]],
        sommar=[("dubbel", [(345, 456), (345, 490), (350, 530), (330, 545), (290, 565), (240, 600), (208, 626)]), ("dubbel", [(345, 456), (420, 456), (448, 470), (456, 520), (478, 570), (500, 640)]),
                ("dubbel", [(202, 680), (250, 705), (300, 750), (340, 800), (368, 836)]), ("enkel", [(440, 610), (330, 612), (285, 630), (270, 655), (275, 684), (320, 690), (370, 660), (440, 650)]), ("enkel", [(380, 676), (420, 716), (470, 690), (520, 668)])]),
    "grus": dict(
        rut=(460, .6585), luft=[(362, 1016), (410, 1022), (470, 1036), (560, 1052)], fot=(148, 648, 932, 988, 5), skal=(.10, .055, 13),
        sula=[(112, 944), (180, 946), (250, 950), (330, 955), (400, 965), (470, 985), (520, 997), (580, 1003), (640, 1000), (700, 990), (780, 970), (830, 955), (885, 940)],
        material="gummi", klack=[(115, 1000), (362, 1012), (362, 1070), (115, 1070)],
        snoren=[[(505, 650), (540, 690), (582, 740), (586, 766), (562, 782), (540, 745), (516, 690), (505, 650)], [(480, 684), (504, 684), (518, 655)], [(545, 738), (580, 770), (622, 806)], [(560, 772), (600, 800), (634, 830)], [(505, 650), (560, 740), (540, 740)]],
        sommar=[("dubbel", [(172, 536), (250, 538), (330, 546), (400, 566), (450, 590), (480, 620), (500, 642)]), ("enkel", [(152, 715), (200, 735), (250, 765), (290, 800), (315, 840), (328, 900), (337, 952)]),
                ("dubbel", [(612, 850), (560, 878), (520, 910), (492, 955), (474, 984)]), ("rand", None)]),
    "varv": dict(
        rut=(460, .6506), fot=(162, 646, 898, 988, 7), skal=(.055, .04, 8), detalj=.55,
        sula=[(100, 978), (150, 890), (200, 900), (260, 912), (340, 930), (420, 945), (480, 968), (560, 1000), (620, 1010), (680, 1008), (750, 990), (820, 960), (870, 930), (890, 890)],
        material="kulor", yttersula=[(100, 1000), (150, 1030), (220, 1052), (300, 1058), (500, 1062), (650, 1060), (720, 1050), (800, 1010), (860, 975), (890, 940)],
        band=[([(140, 768), (250, 790), (295, 830), (330, 880), (400, 920), (490, 970), (420, 947), (260, 914), (140, 890)], .16)],
        snoren=[[(500, 642), (560, 682), (586, 735), (560, 738), (530, 700), (500, 642)], [(500, 642), (530, 700), (600, 790)], [(480, 770), (520, 715)], [(520, 785), (545, 725)], [(560, 800), (580, 745)], [(600, 822), (612, 768)], [(640, 838), (650, 800)]],
        sommar=[("kant", [(250, 790), (295, 830), (330, 880), (400, 920), (490, 970)])]),
    "foaje": dict(
        rut=(520, .558), luft=[(297, 1046), (345, 1062), (410, 1084), (470, 1104), (560, 1118)], fot=(130, 670, 962, 1050, 5), skal=(.09, .055, 11),
        sula=[(95, 955), (160, 980), (230, 990), (300, 1005), (360, 1030), (420, 1050), (500, 1068), (560, 1070), (640, 1064), (720, 1050), (800, 1020), (850, 990), (900, 948)],
        material="lader", klack=[(100, 1010), (297, 1040), (297, 1125), (100, 1125)], spik=(126, 280, 5), fjader=[(290, 1010), (360, 1040), (430, 1066), (510, 1082)],
        band=[([(512, 597), (600, 680), (650, 760), (610, 880), (575, 905), (480, 862), (500, 800), (478, 740), (490, 640)], .10)],
        sommar=[("kant", [(147, 637), (200, 690), (260, 730), (340, 770), (420, 800), (490, 822)]), ("enkel", [(145, 706), (200, 750), (260, 792), (340, 838), (420, 878), (500, 905), (548, 920)]), ("dubbel", [(142, 700), (140, 760), (142, 830), (152, 910), (176, 978)]),
                ("kant", [(648, 764), (622, 830), (590, 898)]), ("enkel", [(502, 806), (540, 832), (582, 852)]), ("enkel", [(500, 790), (540, 740), (578, 686)]), ("krus", [(596, 897), (650, 906), (720, 912), (780, 905), (830, 885), (862, 850)]), ("rand", None)]),
    "mote": dict(
        rut=(480, .5977), luft=[(297, 1032), (350, 1044), (410, 1065), (470, 1088), (570, 1106)], botten=[(470, 1088), (520, 1101), (570, 1106), (640, 1101), (720, 1082), (800, 1052), (860, 1018), (892, 985)], fot=(117, 688, 934, 1034, 5), skal=(.10, .055, 11),
        sula=[(80, 915), (150, 950), (220, 965), (300, 985), (360, 1005), (420, 1030), (480, 1050), (560, 1058), (640, 1052), (720, 1030), (800, 1000), (860, 960), (905, 925)],
        material="lader", klack=[(80, 985), (297, 1030), (297, 1110), (80, 1110)], spik=(112, 280, 6), fjader=[(290, 992), (360, 1018), (430, 1046), (510, 1070)],
        nitar=[], oglor=[(470, 640, 7), (496, 662, 7), (526, 700, 7), (553, 736, 7), (578, 768, 7)],
        snoren=[[(470, 640), (490, 595), (503, 556)], [(496, 662), (520, 625), (538, 606)], [(526, 700), (552, 668), (572, 652)], [(553, 736), (582, 706), (600, 690)], [(578, 768), (596, 750), (608, 735)]],
        sommar=[("kant", [(137, 640), (180, 692), (230, 722), (290, 732), (350, 712), (390, 672), (404, 615)]), ("dubbel", [(410, 640), (440, 680), (490, 740), (515, 780), (521, 830), (511, 868)]), ("dubbel", [(511, 872), (545, 880), (582, 887)]),
                ("kant", [(602, 768), (594, 840), (580, 890)]), ("kant", [(137, 650), (115, 740), (105, 850), (110, 925)]), ("rand", None)]),
    "premiar": dict(
        rut=(420, .7532), fot=(156, 694, 690, 958, 4), skal=(.09, .06, 9), hoj=True,
        sula=[(130, 690), (155, 702), (180, 725), (230, 752), (290, 787), (340, 824), (390, 868), (440, 918), (480, 952), (530, 971), (600, 974), (700, 963), (780, 944), (860, 912)],
        material="tunn", stilett=[(150, 700), (180, 725), (232, 754), (243, 775), (232, 830), (231, 966), (194, 966), (188, 860), (172, 770)], fjader=[(178, 716), (235, 744), (300, 782), (360, 830), (420, 888), (475, 940)],
        sommar=[("kant", [(199, 474), (250, 532), (300, 602), (360, 672), (420, 752), (480, 822), (530, 851), (590, 857), (640, 842), (667, 810)]), ("enkel", [(200, 500), (250, 560), (300, 626), (360, 696), (420, 774), (478, 840), (530, 868), (592, 873), (648, 856), (680, 822)]),
                ("kant", [(200, 470), (260, 522), (330, 592), (400, 652), (470, 722), (530, 762), (600, 786), (645, 788), (667, 806)])]),
    "ballerina": dict(
        rut=(0, 1), fot=(168, 648, 812, 835, 4), skal=(.08, .055, 8), luft=[(349, 843), (400, 844), (460, 846), (560, 849)],
        sula=[(140, 814), (180, 820), (250, 825), (300, 829), (360, 834), (420, 838), (500, 842), (600, 843), (680, 841), (740, 832), (800, 820), (860, 801)],
        material="lader", klack=[(150, 836), (349, 842), (349, 860), (150, 860)], fjader=[(330, 834), (390, 838), (470, 843)],
        band=[([(684, 716), (700, 722), (724, 726), (766, 756), (764, 768), (736, 758), (718, 764), (704, 744), (690, 732)], .16)],
        sommar=[("kant", [(184, 664), (220, 682), (260, 698), (300, 711), (340, 722), (380, 732), (420, 742), (480, 752), (540, 758), (600, 760), (650, 756), (680, 746), (698, 728)]),
                ("enkel", [(190, 677), (240, 698), (300, 717), (360, 733), (420, 749), (480, 765), (540, 774), (600, 775), (650, 771), (680, 759), (702, 742)]),
                ("kant", [(184, 662), (240, 680), (300, 693), (380, 712), (440, 726), (500, 735), (560, 738), (620, 735), (660, 725), (690, 732)]), ("kant", [(181, 668), (170, 720), (168, 770), (178, 816)])]),
    "brygga": dict(
        rut=(520, .5854), fot=(152, 640, 934, 1006, 4), skal=(.09, .06, 12), oppen=True,
        sula=[(110, 860), (128, 872), (150, 900), (200, 910), (300, 912), (400, 962), (500, 1002), (600, 1010), (700, 990), (760, 982), (820, 960), (862, 915), (880, 890)],
        material="kork", yttersula=[(110, 975), (170, 1000), (240, 1030), (300, 1040), (400, 1050), (500, 1055), (600, 1056), (700, 1048), (780, 1025), (850, 985), (880, 955)],
        spannen=[([(476, 642), (552, 716), (520, 814), (451, 742)], 11), ([(645, 796), (722, 862), (702, 916), (624, 862)], 10)], stift=[[(516, 680), (489, 778)], [(684, 829), (664, 888)]],
        band=[([(470, 640), (440, 740), (418, 840), (425, 860), (470, 877), (500, 870), (530, 800), (552, 716)], .10), ([(636, 790), (616, 900), (609, 950), (660, 972), (690, 965), (706, 918), (722, 862)], .10)],
        sommar=[("kant", [(470, 592), (420, 682), (340, 822), (270, 922), (240, 1032)])]),
    "sondag": dict(
        rut=(520, .5783), fot=(148, 650, 948, 1028, 4), skal=(.10, .055, 13), oppen=True,
        sula=[(105, 880), (120, 890), (150, 905), (200, 915), (280, 920), (340, 950), (420, 990), (500, 1015), (600, 1030), (700, 1022), (780, 1000), (850, 960), (885, 925)],
        material="kork", yttersula=[(105, 975), (170, 1010), (240, 1035), (300, 1045), (400, 1055), (500, 1065), (600, 1070), (680, 1066), (760, 1045), (830, 1010), (885, 960)],
        spannen=[([(483, 782), (529, 852), (495, 929), (444, 868)], 8)], stift=[[(506, 816), (469, 898)]],
        band=[([(516, 676), (568, 728), (552, 830), (528, 920), (490, 978), (460, 985), (414, 970), (440, 870), (462, 790), (500, 740)], .10)],
        sommar=[("kant", [(280, 912), (340, 850), (400, 790), (450, 756), (484, 778)]), ("kant", [(282, 914), (260, 960), (242, 1034)])]),
}

SULTATHET = {"lader": .50, "gummi": .85, "skum": .30, "kulor": .22, "kork": .34, "tunn": .6}


def mjuk(b, s):
    return cv2.GaussianBlur(b, (0, 0), s)


def kurva(p, steg=2.0, slut=False, rak=False):
    """Mjuk linje genom punkterna, med jämna steg. rak behåller hörnen."""
    p = np.asarray(p, float)
    if len(p) > 2 and not rak:
        tck, _ = splprep(p.T, s=0, k=min(3, len(p) - 1), per=slut)
        p = np.stack(splev(np.linspace(0, 1, 60 * len(p)), tck), 1)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    t = np.arange(0, d[-1], steg)
    return np.stack([np.interp(t, d, p[:, i]) for i in (0, 1)], 1)


def yta(p):
    m = np.zeros((N, N), np.uint8)
    cv2.fillPoly(m, [np.round(np.asarray(p) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return m.astype(np.float32) / 255


def streck(p, w, slut=False):
    m = np.zeros((N, N), np.uint8)
    cv2.polylines(m, [np.round(np.asarray(p) * 16).astype(np.int32)], slut, 255, max(1, round(w)), cv2.LINE_AA, 4)
    return m.astype(np.float32) / 255


def sidled(p, d):
    """Samma linje, flyttad d punkter åt sidan."""
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
    return p + np.stack([-t[:, 1], t[:, 0]], 1) * d


def stygn(p, w=3.4, sy=13, mellan=6):
    """En söm: tråden lyser mellan hålen."""
    n, i = (sy + mellan) // 2, 0
    while i + sy // 2 < len(p):
        cv2.polylines(_tavla, [np.round(p[i:i + sy // 2 + 1] * 16).astype(np.int32)], False, 255, max(1, round(w)), cv2.LINE_AA, 4)
        i += n
    m = _tavla.astype(np.float32) / 255
    _tavla[:] = 0
    return m


_tavla = np.zeros((N, N), np.uint8)


def skal(m, grund, kant, tjock, R=170):
    """Ett tunt skal runt ett hålrum. Där det kröker sig bort går strålen längs lädret, så där lyser kanten."""
    d = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5)
    def rand(d):
        u = np.clip(d / R, 1e-3, 1)
        return np.where(d > 0, np.minimum(1 / np.sqrt(1 - (1 - u) ** 2 + 1e-4) - 1, 7), 0)
    yttre, inre = rand(d), rand(np.clip(d - tjock, 0, None))
    return m * (grund + kant * mjuk(yttre.astype(np.float32), .9) + kant * .55 * mjuk(inre.astype(np.float32), 1.1) * (d > tjock))


def prickar(m, storlek, andel, s):
    """Korn, kulor och kork: slump i en viss storlek, 0 till 1."""
    b = mjuk(rng.normal(0, 1, (N, N)).astype(np.float32), storlek)
    b /= b.std()
    return m * np.clip((b - np.quantile(b[::8, ::8], 1 - andel)) * s, 0, 1)


def foten(kalla, x0, langd, yh, yb, tar, r):
    """Ställer foten i skon. Hälen och framfoten står på innersulan, benet är lodrätt och tårna ligger plant."""
    ben, k = kalla["ben"], float(kalla["k"])
    f2 = lambda p: F.plats(p, k)                       # ritningens punkter -> källans bild
    s = langd * E / (F.TAN - F.HALEN)                   # ritningens skala -> kortets punkter
    hal, fram = np.array([100., 803.]), np.array([1000., 832.])
    yh, yb = r(yh), r(yb)
    avst = np.linalg.norm(fram - hal) * s
    dy = yb - yh
    dx = np.sqrt(max(avst ** 2 - dy ** 2, 1))
    lut = np.arctan2(dy, dx) - np.arctan2(*(fram - hal)[::-1])
    rot = lambda a: np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
    H = np.array([x0 * E + (hal[0] - F.HALEN) * s * np.cos(lut), yh])
    bak = lambda p: (np.asarray(p, float) - hal) @ rot(lut).T * s + H
    vrist = bak(F.VRISTEN)
    # varje tå viks i sin egen led. De små pekar lite mer nedåt, så att alla når sulan
    ta = lambda p, led, mer=0: (np.asarray(p, float) - led) @ rot(-np.radians(tar) + lut * mer).T * s + bak(led)
    lod = np.clip(lut * .12, -.05, .05)
    ner = lambda p: (np.asarray(p, float) - F.VRISTEN) @ rot(lod).T * s + vrist

    def varp(bild, fran, mask):
        a = np.float32([[0, 0], [1000, 0], [0, 800]])
        M = cv2.getAffineTransform(np.float32(f2(a)), np.float32(fran(a)))
        return cv2.warpAffine(bild * mask, M, (N, N), flags=cv2.INTER_AREA if s * E < 1 else cv2.INTER_CUBIC)
    h, w = ben.shape
    def mask(*p):
        m = np.zeros((h, w), np.uint8)
        for q in p:
            cv2.fillPoly(m, [np.round(f2(q)).astype(np.int32)], 255)
        return mjuk(m.astype(np.float32) / 255, .8)
    STOR, MELLAN, LILL = (1041, 700), (988, 756), (899, 792)
    lill = mask([(904, 758), (960, 774), (1026, 780), (1062, 786), (1110, 800), (1122, 842), (880, 842), (895, 815)])
    mellan = mask([(988, 734), (1034, 733), (1090, 744), (1130, 752), (1180, 760), (1222, 780), (1240, 830), (1122, 842), (1110, 800), (1062, 786), (1026, 780), (960, 774), (985, 772)]) * (1 - lill)
    tarna = np.clip(mask([(1058, 640), (1043, 690), (1035, 732), (989, 741), (985, 772), (960, 774), (904, 760), (897, 815), (880, 842), (1240, 842), (1360, 826), (1360, 640)]), 0, 1)
    stor = tarna * (1 - lill) * (1 - mellan)
    under = mask(F.UNDERBEN)
    # benet förlängs uppåt: skenbenet är rakt, så de översta raderna kan dras ut
    topp = int(f2((0, -150))[1])
    lagg = 1500
    y = np.arange(-lagg, h)
    src = np.where(y > topp, y, topp - (topp - y) * topp / (topp + lagg))
    lang = cv2.remap(ben * under, np.repeat(np.arange(w, dtype=np.float32)[None], len(y), 0), np.repeat(src.astype(np.float32)[:, None], w, 1), cv2.INTER_LINEAR)
    a = np.float32([[0, 0], [1000, 0], [0, 800]])
    M = cv2.getAffineTransform(np.float32(f2(a) + [0, lagg]), np.float32(ner(a)))
    ut = cv2.warpAffine(lang, M, (N, N), flags=cv2.INTER_AREA)
    ut += varp(ben, bak, (1 - tarna) * (1 - under))
    for m, led, mer in ((stor, STOR, 0), (mellan, MELLAN, .16), (lill, LILL, .24)):
        ut += varp(ben, lambda p, led=led, mer=mer: ta(p, led, mer), m * tarna)
    # huden följer samma leder, med mjuk övergång
    p = kurva(F.HUD, 6, False)
    p = np.concatenate([[(-70, y) for y in range(-2400, -400, 100)], p, [(486, y) for y in range(-420, -2500, -100)]])
    mj = lambda v: np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1))
    v_ta = mj((p[:, 0] - 900) / 240)[:, None] * (p[:, 1] > 450)[:, None]
    v_ben = mj((600 - p[:, 1]) / 420)[:, None] * (p[:, 0] < 660)[:, None]
    q = bak(p) * (1 - v_ta) * (1 - v_ben) + ta(p, (1010, 770)) * v_ta + ner(p) * v_ben * (1 - v_ta)
    for i in (0, 1):
        q[:, i] = np.convolve(np.pad(q[:, i], 9, mode="edge"), np.hanning(21)[1:-1] / np.hanning(21).sum(), "valid")
    m = mjuk(yta(q), 2.2)
    d = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5) / (150 * s / .95)
    u = np.clip(d, 0, 1)
    kott = m * (.08 + .19 * np.sqrt(1 - (1 - u) ** 2))
    kott *= 1 + .10 * mjuk(rng.normal(0, 1, (N, N)).astype(np.float32), 5).clip(-.1, .1) * 6
    return ut, kott


def rontga(kort, namn, kalla):
    t = SKOR[namn]
    y0, f = t["rut"]
    r = lambda y: (y0 + (y - y0) * f) * E
    P = lambda p: np.array([(x * E, r(y)) for x, y in p], float)
    sko = V.sko_mask(kort, namn).astype(np.float32)
    sko = np.clip(sko / (255. if sko.max() > 1.5 else 1.), 0, 1)
    # små hål i friläggningen fylls, och luften under hålfoten räknas bort
    kont, trad = cv2.findContours((sko > .5).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    for c, tr in zip(kont, trad[0] if trad is not None else []):
        if tr[3] >= 0 and cv2.contourArea(c) < 9000:
            cv2.drawContours(sko, [c], -1, 1., -1)
            cv2.drawContours(sko, [c], -1, 1., 4)
    if "botten" in t:                                  # där sulan är lika mörk som skuggan under
        sko = np.maximum(sko, yta(np.concatenate([P(t["botten"]), P(t["sula"])[::-1]])) * (np.arange(N)[None] > P(t["botten"])[0][0]))
    if "luft" in t:
        q = P(t["luft"])
        sko *= 1 - yta(np.concatenate([kurva(q), [[q[-1][0], N], [q[0][0], N]]]))
    under = lambda linje: yta(np.concatenate([kurva(P(linje)), [[N + 50, N + 50], [-50, N + 50]]]))
    botten = under(t["sula"]) * sko
    D = np.zeros((N, N), np.float32)
    ovan = sko * (1 - botten)
    g, k, tj = t["skal"]
    if t.get("hoj"):
        ovan = sko * (1 - yta(P(t["stilett"])))
    D += skal(ovan, g, k, tj)
    grå = cv2.cvtColor(kort, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    detalj = np.abs(mjuk(grå, 1.2) - mjuk(grå, 7))
    D += ovan * np.clip(detalj, 0, .16) * t.get("detalj", .5) * 1.5
    # innersulan, en ljus linje strax över sulan
    s = kurva(P(t["sula"]))
    # sulan
    mat = t["material"]
    grund = SULTATHET[mat]
    ys = under(t["yttersula"]) * sko if "yttersula" in t else np.zeros_like(D)
    inne = botten * (1 - ys)
    if mat == "kork":
        D += skal(botten, grund, .04, 9, 60) + prickar(inne, 3.2, .34, .5) * .34 + prickar(inne, 1.4, .3, .5) * .16 + ys * .5 + prickar(ys, 1.6, .4, .5) * .05
    elif mat == "kulor":
        D += skal(botten, grund, .04, 6, 60) + ys * .62
        # skummet är pressat av små kulor: tunna väggar där två kulor möts
        fro = np.ones((N, N), np.uint8)
        gx, gy = np.meshgrid(np.arange(0, N, 23), np.arange(0, N, 21))
        px = np.clip(gx + rng.integers(-8, 9, gx.shape), 0, N - 1), np.clip(gy + rng.integers(-8, 9, gy.shape), 0, N - 1)
        fro[px[1], px[0]] = 0
        _, ut = cv2.distanceTransformWithLabels(fro, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        vagg = ((ut != np.roll(ut, 1, 0)) | (ut != np.roll(ut, 1, 1))).astype(np.float32)
        D += inne * np.clip(mjuk(vagg, 1.3) * 2.2, 0, 1) * .17
    elif mat == "skum":
        D += skal(botten, grund, .05, 9, 60) + ys * .62 + prickar(inne, 1.1, .4, .4) * .06
    else:
        D += skal(botten, grund, .06, 8, 55)
    if "yttersula" in t:
        D += streck(kurva(P(t["yttersula"])), 3) * sko * .22
    # klacken: lager av läder, med spik uppifrån
    if "klack" in t:
        kl = yta(P(t["klack"])) * sko
        D += kl * (.32 if mat == "lader" else .22) + streck(P(t["klack"])[[0, 1, 2]], 3) * sko * .22
        a, b = P(t["klack"])[1], P(t["klack"])[2]
        if mat == "lader":
            for i in range(1, 6):
                y = a[1] + (b[1] - 8 - a[1]) * i / 6
                D -= streck([(0, y - 6), (b[0], y)], 2) * kl * .16
    if "spik" in t:
        x0, x1, n = t["spik"]
        for x in np.linspace(x0, x1, n):
            topp = np.interp(x * E, s[:, 0], s[:, 1]) + 6
            slut = P(t["klack"])[2][1] - 26 - rng.uniform(0, 16)
            D += (streck([(x * E, topp), (x * E + rng.uniform(-2, 2), slut)], 5) * 1.5 + streck([(x * E - 6, topp), (x * E + 6, topp)], 6) * 1.4) * sko
    for x, y, b, h in t.get("halrum", []):
        q = np.array([(x, y), (x + b, y), (x + b, y + h), (x, y + h)], float) * [E, 1]
        q[:, 1] = [r(v) for v in q[:, 1]]
        m = mjuk(yta(q), 4)
        D -= m * .55
        D += streck(q, 3, True) * .14
    if "stilett" in t:
        kl = yta(P(t["stilett"])) * sko
        D += skal(kl, .55, .07, 8, 40)
        D += streck(P([(203, 745), (212, 958)]), 11) * 1.5 + streck(P([(196, 948), (231, 948)]), 3) * .5 + yta(P([(194, 949), (232, 949), (232, 966), (194, 966)])) * sko * .5
        for x, y in ((190, 733), (206, 740), (222, 748)):
            D += streck(P([(x, y - 14), (x + 3, y + 34)]), 5) * 1.3
    if "fjader" in t:
        p = kurva(P(t["fjader"]))
        D += streck(p, 8) * 1.25 * sko
        for e in (p[6], p[-6]):
            D += cv2.circle(np.zeros((N, N), np.float32), tuple(int(v) for v in e), 6, 1.2, -1, cv2.LINE_AA)
    if not t.get("oppen"):
        inn = sidled(s, -9)
        D += streck(inn, 3) * ovan * .22 + yta(np.concatenate([s, inn[::-1]])) * ovan * .10
        # hälkappan och tåhättan är styvare än resten
        d = cv2.distanceTransform((ovan > .5).astype(np.uint8), cv2.DIST_L2, 5)
        xs = np.where(botten.max(0) > .5)[0]
        x = np.arange(N, dtype=np.float32)[None]
        langd = xs[-1] - xs[0]
        ner = np.clip((np.arange(N, dtype=np.float32)[:, None] - (s[:, 1].min() - langd * .22)) / 60, 0, 1)
        if mat != "gummi" or namn == "grus":
            D += ovan * ner * (np.clip((xs[0] + langd * .21 - x) / 26, 0, 1) * .08 + np.clip((x - xs[-1] + langd * .15) / 26, 0, 1) * .07) * (d > 6)
    for p, tat in t.get("band", []):
        rak = len(p) == 6 or len(p) < 6
        q = kurva(P(p + [p[0]]), 2, not rak, rak)
        m = yta(q) * sko
        D += m * tat + streck(q, 3, True) * sko * .16
    if "list" in t:                                    # gummistövelns extra lager längst ner
        q = kurva(P(t["list"]))
        D += under(t["list"]) * ovan * .11 + streck(q, 3) * sko * .2
    if "rand" in t:                                    # och den tjocka kanten högst upp
        q = kurva(P(t["rand"]))
        D += (1 - under(t["rand"])) * sko * .16 + streck(q, 3) * sko * .2
    if "resar" in t:
        q = kurva(P(t["resar"] + [t["resar"][0]]), 2, True)
        m = yta(q)
        x = np.arange(N, dtype=np.float32)[None]
        D += m * (.05 + .09 * (np.sin(x * 2 * np.pi / 9.5) > .15))
    for sort, p in t.get("sommar", []):
        if sort == "rand":
            q = sidled(s, 11)
            D += stygn(q, 4, 14, 8) * sko * .55
            continue
        q = kurva(P(p), rak=sort == "rak")
        if sort == "kant":
            D += streck(q, 3) * .24 + streck(sidled(q, 5), 7) * .05
        elif sort in ("enkel", "rak"):
            D += stygn(q) * .50
        elif sort == "dubbel":
            D += (stygn(sidled(q, 6)) + stygn(sidled(q, -6))) * .46 + streck(sidled(q, 14), 2.4) * .14
        elif sort == "krus":
            D += streck(q, 4) * .25
            for i in range(0, len(q) - 1, 13):
                a, b = sidled(q, 17)[i], sidled(q, -13)[i]
                D += streck([a, b], 6) * .22
    for p in t.get("snoren", []):
        q = kurva(P(p))
        m = streck(q, 15)
        n = np.linspace(0, len(q) * .55, len(q))
        fl = np.zeros((N, N), np.float32)
        for i in range(0, len(q) - 4, 5):
            v = 5.5 if (i // 5) % 2 else -5.5
            cv2.line(fl, tuple(int(c) for c in sidled(q, -v)[i]), tuple(int(c) for c in sidled(q, v)[min(i + 4, len(q) - 1)]), 1, 2, cv2.LINE_AA)
        D += m * .22 + fl * m * .16 + (m - cv2.erode(m, np.ones((5, 5)))) * .12
    metall = np.zeros((N, N), np.float32)
    for x, y, rad in t.get("oglor", []):
        cv2.circle(metall, (int(x * E), int(r(y))), rad + 2, 1.7, 5, cv2.LINE_AA)
    for x, y, rad in t.get("nitar", []):
        cv2.circle(metall, (int(x * E), int(r(y))), int(rad * E), 1.6, -1, cv2.LINE_AA)
        cv2.circle(metall, (int(x * E), int(r(y))), int(rad * E * .5), 2.6, -1, cv2.LINE_AA)
    for x, y, rad in t.get("kedja", []):
        c = (int(x * E), int(r(y)))
        cv2.ellipse(metall, c, (int(rad * 1.7), int(rad * 1.25)), -35, 0, 360, 1.3, -1, cv2.LINE_AA)
        cv2.circle(metall, (c[0] + rad, c[1] - rad // 2), rad, 2.4, 6, cv2.LINE_AA)
        cv2.circle(metall, c, 4, 2.8, -1, cv2.LINE_AA)
    for p, w in t.get("spannen", []):
        q = P(p)
        rund = np.concatenate([np.linspace(q[i] + (q[i - 1] - q[i]) * .1, q[i], 4)[:-1].tolist() + np.linspace(q[i], q[i] + (q[(i + 1) % 4] - q[i]) * .1, 4)[1:].tolist() for i in range(4)])
        metall = np.maximum(metall, mjuk(streck(rund, w, True), .8) * 2.4)
    for p in t.get("stift", []):
        metall = np.maximum(metall, streck(P(p), 7) * 2.2)
    ben, kott = foten(kalla, *t["fot"], r)
    D = np.clip(D, 0, None) + mjuk(metall, .8)
    D = mjuk(D, .7) + ben * 1.62 + kott
    v = 1 - np.exp(-D * 1.12)
    v += mjuk(rng.normal(0, 1, (N, N)).astype(np.float32), .8) * .012 * (.4 + v)
    # väggen bakom, nästan släckt
    liten = cv2.resize(kort, (512, 512), interpolation=cv2.INTER_AREA)
    hal = (cv2.dilate(cv2.resize(sko, (512, 512)), np.ones((11, 11))) > .05).astype(np.uint8)
    fylld = mjuk(cv2.inpaint(liten, hal * 255, 5, cv2.INPAINT_TELEA).astype(np.float32).mean(2), 3)
    m = cv2.resize(mjuk(hal.astype(np.float32), 2), (N, N))
    vagg = cv2.resize(fylld, (N, N), interpolation=cv2.INTER_CUBIC) * m + kort.astype(np.float32).mean(2) * (1 - m)
    vagg = np.clip((vagg - 60) / 190, 0, 1) ** 2.2 * .13
    g = np.clip(vagg * np.exp(-D * .5) + np.clip(v, 0, 1) * .97, 0, 1)
    x = [0, .5, 1]
    ton = np.stack([np.interp(g, x, c) for c in ((5, 120, 244), (15, 158, 249), (51, 222, 255))], -1)
    return np.clip(ton, 0, 255).astype(np.uint8)


if __name__ == "__main__":
    m = Path(sys.argv[1])
    ben, hud, k = F.lyft(m / "rontgen-b.png")
    for n in sys.argv[2:] or SKOR:
        b = rontga(cv2.imread(str(m / f"{n}-stor.png")), n, {"ben": ben, "k": k})
        cv2.imwrite(str(m / f"{n}-rontgen.png"), cv2.cvtColor(b, cv2.COLOR_RGB2BGR))
        print(n, flush=True)
