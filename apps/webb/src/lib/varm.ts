"use client";

import * as THREE from "three";

const bildruta = () => new Promise<void>((r) => { requestAnimationFrame(() => r()); setTimeout(r, 120); });

/**
 * Förbereder en 3D-scen utan att låsa sidan: grafikkortets program byggs i bakgrunden och ytorna läggs upp en per bild.
 * Den första ritningen blir då lika snabb som de andra.
 */
export async function varm(renderare: THREE.WebGLRenderer, scen: THREE.Scene, kamera: THREE.Camera, avbruten: () => boolean): Promise<void> {
  renderare.debug.checkShaderErrors = false;
  await renderare.compileAsync(scen, kamera);
  const ytor = new Set<THREE.Texture>();
  scen.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) for (const y of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap]) if (y) ytor.add(y);
  });
  for (const y of ytor) {
    await bildruta();
    if (avbruten()) return;
    renderare.initTexture(y);
  }
  await bildruta();
}
