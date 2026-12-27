"""Gör sömlösa slingor av de filmade scenerna.

    python loop.py <mapp med mastrar> <ut-namn>=<master> [...]

Efter mastern går det att skriva hur filmen ska gå runt:

    (inget)        gående ben, klipps där steget är likadant
    @5-119         samma sak, men med låsta klippunkter
    @ton           stillastående kamera med regn eller dimma: slutet tonas över i början under en sekund
    @fram-bak      stillastående kamera med något som gungar: filmen spelas fram och sedan baklänges
    @en            spelas en gång och stannar på sista rutan

Skrivs till apps/webb/public/slinga i tre format: AV1 och HEVC i full upplösning, H.264 i lägre för
äldre enheter. Ljudet följer med. Webbplatsen spelar aldrig upp ljud utan att någon har bett om det.
"""
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np

UT = Path(__file__).resolve().parent.parent / "apps/webb/public/slinga"
FPS = 24
BARA_HEVC = "--bara-hevc" in sys.argv  # när bara iPhones fil ska göras om
TON = 5  # rutor som tonas ihop i skarven


def benen(fil, bredd=240):
    """Silhuetten av ben och skor i varje ruta. Husen bakom får inte styra var filmen klipps."""
    c = cv2.VideoCapture(str(fil))
    R = []
    while True:
        ok, f = c.read()
        if not ok:
            break
        h, w = f.shape[:2]
        f = cv2.GaussianBlur(cv2.resize(f, (bredd, bredd * h // w), interpolation=cv2.INTER_AREA), (3, 3), 0)
        H, S, V = cv2.split(cv2.cvtColor(f, cv2.COLOR_BGR2HSV))
        m = ((V < 58) | ((H < 14) & (S > 130) & (V > 60) & (np.arange(f.shape[0])[:, None] > f.shape[0] * .5))).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        n, lapp, stat, _ = cv2.connectedComponentsWithStats(cv2.dilate(m, np.ones((5, 5), np.uint8)))
        storst = 1 + int(stat[1:, 4].argmax())
        R.append(((m & (lapp == storst)).astype(bool), f.astype(np.float32) / 255))
    return R


def olika(p, q):
    """0 när benen står likadant, 1 när ingenting stämmer."""
    alla = p[0] | q[0]
    return float(np.abs(p[1][alla] - q[1][alla]).mean() * 2 + (1 - (p[0] & q[0]).sum() / max(1, alla.sum())) * .5)


def skarvar(filer):
    """Klipper varje film där steget är likadant i början och slutet, och helst likadant i alla filmerna.

    Då syns inget dubbelt ben när filmen börjar om, och det går att klippa rakt från golv till golv.
    """
    M = {f: benen(f) for f in filer}
    val = {}
    for f, R in M.items():
        n = len(R)
        alla = [(np.mean([olika(R[a + k], R[b - TON + k]) for k in range(0, TON, 2)]) - (b - a) * .0006, a, b)
                for a in range(1, 40) for b in range(a + 62, n - 1)]
        val[f] = sorted(alla)[:60]
    forsta = filer[0]
    bast = None
    for c0, a0, b0 in val[forsta]:
        ref = M[forsta][a0 + TON]
        summa, plan = c0 * 2, {forsta: (a0, b0, c0, 0)}
        for f in filer[1:]:
            k = min(((c * 2 + olika(ref, M[f][a + TON]) * .3, a, b, c, olika(ref, M[f][a + TON])) for c, a, b in val[f]), key=lambda x: x[0])
            summa += k[0]
            plan[f] = k[1:]
        if bast is None or summa < bast[0]:
            bast = (summa, plan)
    return bast[1]


def ffmpeg(*a):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *map(str, a)], check=True)


def kor(par, mapp, a, b):
    namn, master, satt = par
    # Finns filmen med fotots skärpa (skarp.py) används den, annars den uppskalade.
    kalla = next(p for p in (mapp / f"{master}-skarp.mp4", mapp / f"{master}-4k.mp4") if p.exists())
    UT.mkdir(parents=True, exist_ok=True)
    s = lambda i: i / FPS
    ton = 24 if satt == "ton" else TON
    t = ton / FPS
    if satt == "en":
        bild, ljud = f"[0:v]fps={FPS}[v]", "[1:a]anull[l]"
    elif satt == "fram-bak":
        # Första och sista rutan visas bara en gång, annars stannar rörelsen till. Ljudet går alltid framåt.
        n = b - a
        bild = (f"[0:v]trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS,fps={FPS},split[x][y];"
                f"[y]trim=start_frame=1:end_frame={n - 1},setpts=PTS-STARTPTS,reverse[z];[x][z]concat=n=2:v=1:a=0[v]")
        ljud = (f"[1:a]atrim={s(a):.5f}:{s(b):.5f},asetpts=PTS-STARTPTS,asplit=3[p][q][r];"
                f"[p][q]acrossfade=d=0.5[pq];[pq][r]acrossfade=d=0.5,atrim=0.5:{.5 + s(2 * n - 2):.5f},asetpts=PTS-STARTPTS,"
                f"afade=t=in:d=0.15,afade=t=out:st={s(2 * n - 2) - .15:.5f}:d=0.15[l]")
    else:
        langd = s(b - a - ton)
        bild = (f"[0:v]split[x][y];[x]trim=start_frame={a + ton}:end_frame={b},setpts=PTS-STARTPTS,fps={FPS}[A];"
                f"[y]trim=start_frame={a}:end_frame={a + ton},setpts=PTS-STARTPTS,fps={FPS}[B];"
                f"[A][B]xfade=transition=fade:duration={t:.5f}:offset={langd - t:.5f}[v]")
        ljud = (f"[1:a]asplit[p][q];[p]atrim={s(a + ton):.5f}:{s(b):.5f},asetpts=PTS-STARTPTS[P];"
                f"[q]atrim={s(a):.5f}:{s(a + ton):.5f},asetpts=PTS-STARTPTS[Q];[P][Q]acrossfade=d={t:.5f}:c1=qsin:c2=qsin[l]")
    mellan = mapp / f"{namn}-slinga.mkv"
    ffmpeg("-i", kalla, "-i", mapp / f"{master}.mp4", "-filter_complex", f"{bild};{ljud}", "-map", "[v]", "-map", "[l]",
           "-c:v", "libx264", "-preset", "ultrafast", "-qp", "8", "-c:a", "pcm_s16le", mellan)
    lang = 4 if satt == "fram-bak" else 0  # dubbelt så lång film, så den packas hårdare
    aac = ["-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"]
    farg = ["-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709"]
    if not BARA_HEVC:
        ffmpeg("-i", mellan, "-c:v", "libsvtav1", "-preset", "6", "-crf", str(24 + lang), "-g", "48", *farg, *aac, UT / f"{namn}-4k-av1.mp4")
    ffmpeg("-i", mellan, "-c:v", "libx265", "-preset", "fast", "-crf", str(19.5 + lang / 4), "-tag:v", "hvc1", "-x265-params", "log-level=error:no-sao=1", *farg, *aac, UT / f"{namn}-4k-hevc.mp4")
    if not BARA_HEVC:
        ffmpeg("-i", mellan, "-vf", "scale='if(gt(iw,ih),1920,1080)':-2:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", *farg, *aac, UT / f"{namn}-hd.mp4")
    mellan.unlink()
    return f"{namn}: ruta {a} till {b}, " + ", ".join(f"{p.name.removeprefix(namn + '-')} {p.stat().st_size / 1e6:.1f} MB" for p in sorted(UT.glob(f"{namn}-*")))


if __name__ == "__main__":
    mapp = Path(sys.argv[1])
    jobb, last = [], {}
    for x in (y for y in sys.argv[2:] if not y.startswith("--")):
        ut, _, m = x.partition("=")
        m, _, satt = m.partition("@")
        jobb.append((ut, m, satt))
        fil = mapp / f"{m}.mp4"
        if satt in ("ton", "fram-bak", "en"):
            last[fil] = (0, int(cv2.VideoCapture(str(fil)).get(cv2.CAP_PROP_FRAME_COUNT)), 0, 0)
        elif satt:
            last[fil] = (*map(int, satt.split("-")), 0, 0)
    fria = [mapp / f"{m}.mp4" for _, m, _ in jobb if mapp / f"{m}.mp4" not in last]
    plan = {**(skarvar(fria) if fria else {}), **last}
    for f, (a, b, slinga, _) in plan.items():
        print(f"{f.stem}: ruta {a} till {b}" + (f", skillnad i skarven {slinga + (b - a) * .0006:.3f}" if slinga else ", låst"), flush=True)
    with ThreadPoolExecutor(2) as p:
        for r in p.map(lambda j: kor(j, mapp, *plan[mapp / f"{j[1]}.mp4"][:2]), jobb):
            print(r, flush=True)
