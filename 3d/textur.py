"""Kardua 3D: gör de små upprepningsbara texturerna i 3d/texturer.

Läder och linne bygger på skannade CC0-ytor (se KALLOR.md), resten är räknat fram här.
    python textur.py <mapp med fitout-assets *.jpg.webp>
"""
import os
import sys
import numpy as np
import cv2
from PIL import Image
from scipy.ndimage import gaussian_filter

UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'texturer')


def frek(n, m=None):
    return np.meshgrid(np.fft.fftfreq(m or n), np.fft.fftfreq(n))


def hojd_ur_normal(fil, f0):
    """Normal map -> sömlös höjd i pixlar (Frankot-Chellappa), utan stora svep."""
    a = cv2.imread(fil)[..., ::-1].astype(float) / 127.5 - 1
    nx, ny, nz = a[..., 0], a[..., 1], np.maximum(a[..., 2], .2)
    p, q = -nx / nz, ny / nz
    fx, fy = frek(a.shape[0], a.shape[1])
    F = (-1j * fx * np.fft.fft2(p - p.mean()) - 1j * fy * np.fft.fft2(q - q.mean())) / (2 * np.pi * (fx ** 2 + fy ** 2) + 1e-12)
    F *= 1 - np.exp(-(fx ** 2 + fy ** 2) / f0 ** 2)
    F[0, 0] = 0
    return np.real(np.fft.ifft2(F))


def periodiskt_brus(n, skala, fro, okt=1):
    """Gaussiskt brus med våglängd ~skala px, sömlöst, std 1."""
    fx, fy = frek(n)
    ut = 0
    for o in range(okt):
        r = np.random.default_rng(fro + o).normal(size=(n, n))
        f = np.hypot(fx, fy) * skala / 2 ** o
        b = np.real(np.fft.ifft2(np.fft.fft2(r) * np.exp(-((f - 1) / .6) ** 2)))
        ut = ut + b / b.std() * .55 ** o
    return ut / ut.std()


def storre(a, fro):
    """512-ruta -> 1024-ruta där två förskjutna kopior blandas, så upprepningen inte syns."""
    n = a.shape[0]
    A = np.tile(a, (2, 2))
    B = np.roll(np.tile(a[::-1, ::-1], (2, 2)), (n // 3, n // 2 + 57), (0, 1))
    m = 1 / (1 + np.exp(-periodiskt_brus(2 * n, 420, fro) * 6))
    med = a.mean()
    return med + ((A - med) * m + (B - med) * (1 - m)) / np.sqrt(m ** 2 + (1 - m) ** 2)


def normal(h, px_mm, py_mm=None):
    """Höjd i mm -> tangentnormal (OpenGL, som glTF vill ha den)."""
    py_mm = px_mm if py_mm is None else py_mm
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px_mm)
    dy = -(np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * py_mm)
    n = np.stack([-dx, -dy, np.ones_like(h)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5


def spara(namn, a, q, mapp=None):
    a = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
    Image.fromarray(a).save(os.path.join(mapp or UT, namn + '.webp'), quality=q, method=6)


def gra3(a):
    return np.repeat(a[..., None], 3, -1)


def orm(ao, grov):
    return np.stack([ao, grov, np.zeros_like(grov)], -1)


def norm01(a, lo=1, hi=99):
    l, h = np.percentile(a, [lo, hi])
    return np.clip((a - l) / (h - l), 0, 1)


def lader(kalla):
    """82 mm skannad narv -> 164 mm ruta, 1024 px."""
    h = hojd_ur_normal(f'{kalla}/fabric.leather_nor_gl.jpg.webp', .03)
    h = storre(h / h.std(), 3)
    H = .024 * h + .005 * periodiskt_brus(1024, 5.5, 11, 2) + .022 * periodiskt_brus(1024, 60, 12, 2)   # mm
    spara('lader_normal', normal(H, 164 / 1024), 80)
    g = storre(cv2.imread(f'{kalla}/fabric.leather_arm.jpg.webp')[..., 1] / 255., 3)
    r = .50 + (g - g.mean()) * .5 + .014 * periodiskt_brus(1024, 130, 21, 3)
    spara('lader_orm', orm(1 - .3 * norm01(-h), np.clip(r, .27, .75)), 55)
    t = cv2.cvtColor(cv2.imread(f'{kalla}/fabric.leather_diff.jpg.webp'), cv2.COLOR_BGR2GRAY).astype(float)
    t = storre(t - gaussian_filter(t, 25, mode='wrap'), 3)
    spara('lader_ton', gra3(np.clip(.92 + .017 * t / t.std() + .026 * periodiskt_brus(1024, 260, 31, 3), .7, 1)), 60)


def rips():
    """Ripsband: ribbor tvärs över bandet, 8 mm ruta."""
    U, V = np.meshgrid(np.arange(256) / 256, np.arange(256) / 256)
    h = np.abs(np.sin(np.pi * 8 * U + .10 * np.sin(2 * np.pi * V))) ** .7 * (1 + .06 * np.sin(2 * np.pi * 16 * V))
    fib = gaussian_filter(np.random.default_rng(6).normal(size=h.shape), 1.1, mode='wrap')
    spara('rips_normal', normal(.20 * h + .008 * fib / fib.std(), 8 / 256), 74)


def snore():
    """Vävt platt bomullssnöre: 10 mm längd x hela bredden (7 mm)."""
    U, V = np.meshgrid(np.arange(512) / 512, np.arange(384) / 384)
    a, b = U * 8 + V * 7, U * 8 - V * 7
    fa, fb = a % 1, b % 1
    rut = (np.floor(a) + np.floor(b)) % 2 == 1
    sa = np.sin(np.pi * fa) ** .55 * (.45 + .55 * np.sin(np.pi * fb))
    sb = np.sin(np.pi * fb) ** .55 * (.45 + .55 * np.sin(np.pi * fa))
    h = np.where(rut, sa + .07 * np.sin(8 * np.pi * fa), sb + .07 * np.sin(8 * np.pi * fb))
    h = cv2.GaussianBlur(np.tile(h, (3, 3)), (0, 0), 2.2)[384:768, 512:1024]
    fib = cv2.GaussianBlur(np.tile(np.random.default_rng(5).normal(size=h.shape), (3, 3)), (0, 0), 1.3)[384:768, 512:1024]
    h = h + .06 * fib / fib.std()
    spara('snore_normal', normal(.26 * h, 10 / 512), 78)
    spara('snore_ton', gra3(np.clip(.50 + .52 * norm01(h), 0, 1)), 62)


def gummi():
    """Fint pressad gummiyta, 26 mm ruta."""
    h = .010 * periodiskt_brus(512, 6, 41, 2) + .010 * periodiskt_brus(512, 40, 42)
    spara('gummi_normal', normal(h, 26 / 512), 70)
    r = .52 + .035 * periodiskt_brus(512, 120, 43, 4)
    spara('gummi_orm', orm(np.ones_like(r), r), 50)


if __name__ == '__main__':
    os.makedirs(UT, exist_ok=True)
    lader(sys.argv[1]); snore(); gummi(); rips()
    print({f: os.path.getsize(f'{UT}/{f}') for f in sorted(os.listdir(UT))})
