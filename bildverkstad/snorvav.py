"""Rätar ut en bit av det blå snöret i skovard.webp till en remsa som går att upprepa.

    python snorvav.py

Skriver apps/webb/public/bilder/snorvav.webp. Snörningen ritar snöret med den, så att väven är fotograferad.
"""
from pathlib import Path

import cv2
import numpy as np

BILDER = Path(__file__).resolve().parent.parent / "apps/webb/public/bilder"
# Snörets mitt och halva bredd i fotot, i punkter.
BANA = np.array([(3722, 1421), (3752, 1399), (3790, 1376), (3830, 1354), (3870, 1333), (3902, 1319)], np.float32)
HALV = 20.5
FORSKJUT = -5
HOJD = 56


def main():
    b = cv2.imread(str(BILDER / "skovard.webp")).astype(np.float32)
    langd = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(BANA, axis=0), axis=1))])
    n = int(langd[-1])
    s = np.arange(n, dtype=np.float32)
    k = [np.poly1d(np.polyfit(langd, BANA[:, i], 3)) for i in (0, 1)]
    mitt = np.stack([k[0](s), k[1](s)], 1)
    rikt = np.gradient(mitt, axis=0)
    rikt /= np.linalg.norm(rikt, axis=1, keepdims=True)
    tvar = np.stack([-rikt[:, 1], rikt[:, 0]], 1)
    v = np.linspace(FORSKJUT - HALV, FORSKJUT + HALV, HOJD, dtype=np.float32)
    x = (mitt[:, 0][None] + v[:, None] * tvar[:, 0][None]).astype(np.float32)
    y = (mitt[:, 1][None] + v[:, None] * tvar[:, 1][None]).astype(np.float32)
    r = cv2.remap(b, x, y, cv2.INTER_CUBIC)
    # Jämna ljuset längs snöret, så att remsan inte får ränder när den upprepas.
    grov = cv2.GaussianBlur(r, (0, 0), sigmaX=22, sigmaY=.1)
    r = np.clip(r / np.maximum(grov, 1) * grov.mean(axis=1, keepdims=True), 0, 255)
    r = r[:, 24:176]
    # Samma solljus som på skon i snorning.webp.
    f = cv2.cvtColor(r.astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    f[..., 1] = np.clip(f[..., 1] * 1.14, 0, 255)
    f[..., 2] = np.clip(f[..., 2] * 1.22, 0, 255)
    r = cv2.cvtColor(f.astype(np.uint8), cv2.COLOR_HSV2BGR)
    ut = np.concatenate([r, r[:, ::-1]], 1).astype(np.uint8)
    cv2.imwrite(str(BILDER / "snorvav.webp"), ut, [cv2.IMWRITE_WEBP_QUALITY, 92])
    print(ut.shape)


main()
