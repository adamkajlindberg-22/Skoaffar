"""Gör sömlösa slingor av de filmade scenerna.

    python loop.py <mapp med mastrar> <ut-namn>=<master> [...]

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
TON = 10  # rutor som tonas ihop i skarven


def skarv(fil):
    """Hittar två ögonblick där steget är likadant, så att skarven hamnar mitt i samma rörelse."""
    c = cv2.VideoCapture(str(fil))
    R = []
    while True:
        ok, f = c.read()
        if not ok:
            break
        h, w = f.shape[:2]
        g = cv2.cvtColor(cv2.resize(f, (192, 192 * h // w), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
        R.append(g.astype(np.float32))
    n = len(R)
    bast = min(
        ((np.mean([np.abs(R[a + k] - R[b - TON + k]).mean() for k in range(0, TON, 3)]) - (b - a) * 0.012, a, b)
         for a in range(1, 34) for b in range(a + 72, n - 1)),
        key=lambda x: x[0],
    )
    return bast[1], bast[2]


def ffmpeg(*a):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *map(str, a)], check=True)


def kor(par, mapp):
    namn, master = par
    kalla = mapp / f"{master}-4k.mp4"
    a, b = skarv(mapp / f"{master}.mp4")
    UT.mkdir(parents=True, exist_ok=True)
    s = lambda i: i / FPS
    t = TON / FPS
    langd = s(b - a - TON)
    bild = (f"[0:v]split[x][y];[x]trim=start_frame={a + TON}:end_frame={b},setpts=PTS-STARTPTS,fps={FPS}[A];"
            f"[y]trim=start_frame={a}:end_frame={a + TON},setpts=PTS-STARTPTS,fps={FPS}[B];"
            f"[A][B]xfade=transition=fade:duration={t:.5f}:offset={langd - t:.5f}[v]")
    ljud = (f"[1:a]asplit[p][q];[p]atrim={s(a + TON):.5f}:{s(b):.5f},asetpts=PTS-STARTPTS[P];"
            f"[q]atrim={s(a):.5f}:{s(a + TON):.5f},asetpts=PTS-STARTPTS[Q];[P][Q]acrossfade=d={t:.5f}:c1=qsin:c2=qsin[l]")
    mellan = mapp / f"{namn}-slinga.mkv"
    ffmpeg("-i", kalla, "-i", mapp / f"{master}.mp4", "-filter_complex", f"{bild};{ljud}", "-map", "[v]", "-map", "[l]",
           "-c:v", "libx264", "-preset", "ultrafast", "-qp", "8", "-c:a", "pcm_s16le", mellan)
    aac = ["-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"]
    farg = ["-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709"]
    ffmpeg("-i", mellan, "-c:v", "libsvtav1", "-preset", "6", "-crf", "24", "-g", "48", *farg, *aac, UT / f"{namn}-4k-av1.mp4")
    ffmpeg("-i", mellan, "-c:v", "libx265", "-preset", "fast", "-crf", "22", "-tag:v", "hvc1", "-x265-params", "log-level=error", *farg, *aac, UT / f"{namn}-4k-hevc.mp4")
    ffmpeg("-i", mellan, "-vf", "scale='if(gt(iw,ih),1920,1080)':-2:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", *farg, *aac, UT / f"{namn}-hd.mp4")
    mellan.unlink()
    return f"{namn}: ruta {a} till {b}, " + ", ".join(f"{p.name.removeprefix(namn + '-')} {p.stat().st_size / 1e6:.1f} MB" for p in sorted(UT.glob(f"{namn}-*")))


if __name__ == "__main__":
    mapp = Path(sys.argv[1])
    jobb = [x.split("=") for x in sys.argv[2:]]
    with ThreadPoolExecutor(2) as p:
        for r in p.map(lambda j: kor(j, mapp), jobb):
            print(r, flush=True)
