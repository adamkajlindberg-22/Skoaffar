"use client";

import * as THREE from "three";

const bildruta = () => new Promise<void>((r) => { requestAnimationFrame(() => r()); setTimeout(r, 120); });

/** Väntar in grafikkortet utan att låsa sidan. En fråga direkt hade stoppat allt tills kön var tom. */
async function klart(renderare: THREE.WebGLRenderer): Promise<void> {
  const gl = renderare.getContext() as WebGL2RenderingContext;
  const staket = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const sist = performance.now() + 4000;
  do await bildruta(); while (staket && performance.now() < sist && gl.clientWaitSync(staket, 0, 0) === gl.TIMEOUT_EXPIRED);
  gl.deleteSync(staket);
}

/** Lagret som bara uppvärmningen ser. */
const LAGER = 30;
const varma = new WeakSet<THREE.Material>();
const skuggat = new WeakSet<THREE.WebGLRenderer>();

/**
 * Förbereder en 3D-scen utan att låsa sidan: grafikkortets program byggs i bakgrunden, ytorna läggs upp en per bild,
 * och varje del ritas en gång i en liten osynlig bild. Den första riktiga ritningen blir då lika snabb som de andra.
 */
export async function varm(renderare: THREE.WebGLRenderer, scen: THREE.Scene, kamera: THREE.Camera, avbruten: () => boolean): Promise<void> {
  renderare.debug.checkShaderErrors = false;
  /* three väntar tills programmen är klara, hur länge som helst. Tar telefonen tillbaka grafikkortet under tiden blir de aldrig det, så efter åtta sekunder går vi vidare. */
  await Promise.race([renderare.compileAsync(scen, kamera), new Promise((r) => setTimeout(r, 8000))]);
  if (avbruten()) return;
  const ytor = new Set<THREE.Texture>();
  const delar = new Map<THREE.Material, THREE.Mesh>();
  scen.traverse((o) => {
    if ((o as THREE.Light).isLight) o.layers.enable(LAGER);
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) {
      if (varma.has(m)) continue;
      delar.set(m, o);
      for (const y of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap]) if (y) ytor.add(y);
    }
  });
  for (const y of ytor) {
    await bildruta();
    if (avbruten()) return;
    renderare.initTexture(y);
  }
  await klart(renderare);

  /* Räknas som skärmen, så att samma program används som i den riktiga bilden. */
  const dold = Object.assign(new THREE.WebGLRenderTarget(16, 16, { samples: 4, colorSpace: renderare.outputColorSpace as THREE.ColorSpace }), { isXRRenderTarget: true });
  dold.texture.internalFormat = "RGBA8";
  const oga = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  oga.position.set(3, 4, 6);
  oga.lookAt(0, 0.5, 0);
  oga.layers.set(LAGER);
  for (const [m, del] of delar) {
    if (avbruten()) break;
    ritaEnsam(renderare, scen, oga, dold, del, !skuggat.has(renderare) && del.castShadow);
    if (del.castShadow) skuggat.add(renderare);
    varma.add(m);
    await klart(renderare);
  }
  dold.dispose();
}

/** Ritar en enda del. Allt ställs tillbaka innan funktionen är klar, så den synliga bilden påverkas inte. */
function ritaEnsam(renderare: THREE.WebGLRenderer, scen: THREE.Scene, oga: THREE.Camera, dold: THREE.WebGLRenderTarget, del: THREE.Mesh, skugga: boolean): void {
  const gomda: THREE.Object3D[] = [];
  for (let o: THREE.Object3D | null = del; o; o = o.parent) if (!o.visible) { gomda.push(o); o.visible = true; }
  const gallra = del.frustumCulled;
  del.frustumCulled = false;
  del.layers.enable(LAGER);
  /* Skuggorna är stora och har ett enda program. Det räcker att rita dem en gång. */
  const auto = renderare.shadowMap.autoUpdate;
  renderare.shadowMap.autoUpdate = skugga;
  renderare.setRenderTarget(dold);
  renderare.render(scen, oga);
  renderare.setRenderTarget(null);
  del.layers.disable(LAGER);
  del.frustumCulled = gallra;
  for (const o of gomda) o.visible = false;
  renderare.shadowMap.autoUpdate = auto;
}
