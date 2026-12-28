"""Kvadratiska kort av skorna på skoväggen, `skovagg-ren.png`. Alla är beskurna likadant, så att hyllan går i linje.

    python hylla_kort.py <mapp med mastrar> <RealESRGAN_x4plus.pth> [sko ...]

Skon är 720 punkter bred i mastern. Den förstoras med Real-ESRGAN och får tillbaka originalets korn, så att
lädret inte blir vaxigt. Kräver torch och spandrel. Skriver `<sko>-stor.png` i samma mapp, som `bilder.py vaggen` läser.
"""
import sys
import time
from pathlib import Path

import cv2
import numpy as np
import torch
from spandrel import ModelLoader

from skovagg import PLATS, ruta

if __name__ == "__main__":
    m = Path(sys.argv[1])
    torch.set_num_threads(4)
    natet = ModelLoader(device="cpu").load_from_file(sys.argv[2]).model.eval().to(memory_format=torch.channels_last)
    b = cv2.imread(str(m / "skovagg-ren.png"))
    for namn in sys.argv[3:] or PLATS:
        t = time.time()
        x, y, n = ruta(namn)
        bit = b[y:y + n, x:x + n].astype(np.float32) / 255
        ut, R, M = np.zeros((n * 4, n * 4, 3), np.float32), 244, 14
        with torch.inference_mode(), torch.autocast("cpu", dtype=torch.bfloat16):
            for j in range(0, n, R):
                for i in range(0, n, R):
                    a, c = max(0, j - M), max(0, i - M)
                    d = bit[a:j + R + M, c:i + R + M, ::-1].transpose(2, 0, 1).copy()
                    s = natet(torch.from_numpy(d)[None].to(memory_format=torch.channels_last))[0].float().clamp(0, 1).numpy().transpose(1, 2, 0)[..., ::-1]
                    h, w = min(R, n - j) * 4, min(R, n - i) * 4
                    ut[j * 4:j * 4 + h, i * 4:i * 4 + w] = s[(j - a) * 4:(j - a) * 4 + h, (i - c) * 4:(i - c) * 4 + w]
        ut = cv2.resize(ut, (2048, 2048), interpolation=cv2.INTER_AREA)
        rak = cv2.resize(bit, (2048, 2048), interpolation=cv2.INTER_CUBIC)
        # originalets fina struktur tillbaka: det nätet slätade ut
        ut += (rak - cv2.GaussianBlur(rak, (0, 0), 2.4)) * .35
        cv2.imwrite(str(m / f"{namn}-stor.png"), np.clip(ut * 255, 0, 255).astype(np.uint8))
        print(namn, round(time.time() - t, 1), "s", flush=True)
