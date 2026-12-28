"""Färgar om skon i ett foto. Används för exempelskorna, så att varje färg slipper ett eget foto.

Lädrets färg delas i två: ljuset som färgats av lädret och glansen som studsar på ytan.
Bara den första delen får ny färg. Glans, veck, sömmar och skuggor är fotots egna.
Var lädret finns står i konturer.py.
"""
import cv2
import numpy as np

# Lädrets egen färg i fullt ljus, linjärt.
LADER = {
    "vit": ((0.80, 0.78, 0.74), 0.62, 1.0),
    "svart": ((0.018, 0.018, 0.021), 0.9, 1.25),
    "marin": ((0.013, 0.022, 0.058), 0.95, 1.1),
    "konjak": ((0.30, 0.092, 0.028), 0.95, 1.0),
}

lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)


def farga(b, mask, farg, bas=None, himmel=1.0):
    """himmel under 1 drar ner det blå i glansen. Skogens blå himmel syns som fläckar när lädret blir ljusare."""
    mal, kontrast, glansvikt = LADER[farg]
    f = lin(b.astype(np.float32) / 255)
    bas = lin(np.array(bas, np.float32) / 255) if bas is not None else np.median(f[mask > .9], 0)
    # Glansen är ofärgad, så den syns som det som är för mycket i blått jämfört med lädret.
    kb = bas[2] / bas[0]
    glans = np.clip((f[..., 2] - kb * f[..., 0]) / (1 - kb), 0, None)
    ljus = np.clip(f[..., 0] - glans, 0, None) / bas[0]
    if himmel < 1:
        # Där himlen speglas täcker glansen lädret helt. Lite av färgen under ska ändå synas.
        ljus = np.maximum(ljus, np.minimum(f.mean(-1) / np.mean(bas), 3) * .5)
        glans = glans * himmel
    if farg == "vit":
        # Vitt läder är jämnare än brunt. Skuggorna står kvar, men molnigheten i det ljusa slätas ut.
        ljus = np.where(ljus < 1, 1 - np.clip(1 - ljus, 0, 1) ** 1.6, ljus)
    ljus = ljus ** kontrast
    ny = ljus[..., None] * np.array(mal, np.float32) + glans[..., None] * glansvikt
    if farg == "vit":
        ny = ny / (1 + np.clip(ny - .72, 0, None) * .9)
    m = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), .7)[..., None]
    return np.clip(srgb(f * (1 - m) + ny * m) * 255, 0, 255).astype(np.uint8)
