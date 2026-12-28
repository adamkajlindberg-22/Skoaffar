"use client";

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { dampaSnore } from "./stall";

/** Skon i meter, stående på golvet med mitten i origo. */
export interface Rumssko {
  grupp: THREE.Group;
  /** Gör skon så stor att innersulan blir lika lång som skons innermått, i millimeter. */
  storlek: (inreMm: number) => void;
  /** Hela skons längd i millimeter, från häl till tå på utsidan. */
  langd: (inreMm: number) => number;
}

/** Hämtar skon. Skalan räknas från innersulan i modellen, så att foten får lika mycket plats som i den riktiga skon. */
export async function laddaRumssko(adress: string): Promise<Rumssko> {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(adress);
  scene.updateMatrixWorld(true);
  const lada = new THREE.Box3().setFromObject(scene);
  const mitt = lada.getCenter(new THREE.Vector3());
  const yta = lada.getSize(new THREE.Vector3());
  let sula = 0;
  scene.traverse((o) => { if (o instanceof THREE.Mesh && /^innersula/i.test(o.name)) { const m = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); sula = Math.max(sula, m.x, m.z); } });
  if (!sula) sula = Math.max(yta.x, yta.z) * 0.95;
  scene.position.set(-mitt.x, -lada.min.y, -mitt.z);
  scene.traverse((o) => { if (o instanceof THREE.Mesh) for (const m of [o.material].flat()) dampaSnore(m); });
  const grupp = new THREE.Group();
  grupp.add(scene);
  return { grupp, storlek: (mm) => { grupp.scale.setScalar(mm / 1000 / sula); grupp.updateMatrixWorld(true); }, langd: (mm) => (Math.max(yta.x, yta.z) / sula) * mm };
}

/**
 * Bakar in texturernas läge i själva formen. iPhones visare räknar fel på upprepade texturer,
 * och den kan inte visa båda sidorna av ett tyg, så fodret får en baksida.
 */
function forIphone(sko: THREE.Group): THREE.Group {
  sko.updateMatrixWorld(true);
  const ut = new THREE.Group();
  const enkla = new Map<THREE.Texture, THREE.Texture>();
  const enkel = (t: THREE.Texture | null) => {
    if (!t) return null;
    if (!enkla.has(t)) {
      const k = t.clone();
      k.repeat.set(1, 1); k.offset.set(0, 0); k.rotation = 0;
      k.wrapS = k.wrapT = THREE.RepeatWrapping;
      k.userData = { ...t.userData, mimeType: "image/jpeg" };
      enkla.set(t, k);
    }
    return enkla.get(t)!;
  };
  sko.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const kalla = o.geometry as THREE.BufferGeometry;
    const gammal = o.material as THREE.MeshStandardMaterial;
    const karta = gammal.map ?? gammal.normalMap ?? gammal.roughnessMap;
    const g = new THREE.BufferGeometry();
    const n = kalla.attributes.position!.count;
    const las = (namn: string, i: number, av: THREE.Vector3) => av.fromBufferAttribute(kalla.attributes[namn] as THREE.BufferAttribute, i);
    const p = new THREE.Vector3(), normalmatris = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    const lage = new Float32Array(n * 3), norm = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { las("position", i, p).applyMatrix4(o.matrixWorld).toArray(lage, i * 3); las("normal", i, p).applyMatrix3(normalmatris).normalize().toArray(norm, i * 3); }
    let uv: Float32Array | null = null;
    if (karta && kalla.attributes.uv) {
      karta.updateMatrix();
      uv = new Float32Array(n * 2);
      const q = new THREE.Vector2();
      for (let i = 0; i < n; i++) q.fromBufferAttribute(kalla.attributes.uv as THREE.BufferAttribute, i).applyMatrix3(karta.matrix).toArray(uv, i * 2);
    }
    let index = [...(kalla.index?.array ?? Array.from({ length: n }, (_, i) => i))];
    const dubbel = gammal.side === THREE.DoubleSide;
    const tva = <T extends Float32Array>(a: T, minus = false) => { const b = new Float32Array(a.length * 2); b.set(a); b.set(minus ? a.map((v) => -v) : a, a.length); return b; };
    g.setAttribute("position", new THREE.BufferAttribute(dubbel ? tva(lage) : lage, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(dubbel ? tva(norm, true) : norm, 3));
    if (uv) g.setAttribute("uv", new THREE.BufferAttribute(dubbel ? tva(uv) : uv, 2));
    if (dubbel) { const bak: number[] = []; for (let i = 0; i < index.length; i += 3) bak.push(index[i]! + n, index[i + 2]! + n, index[i + 1]! + n); index = index.concat(bak); }
    g.setIndex(index);
    const m = new THREE.MeshStandardMaterial({
      name: gammal.name, color: gammal.color, roughness: gammal.roughness, metalness: gammal.metalness, normalScale: gammal.normalScale,
      map: uv ? enkel(gammal.map) : null, normalMap: uv ? enkel(gammal.normalMap) : null, roughnessMap: uv ? enkel(gammal.roughnessMap) : null,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.name = o.name;
    ut.add(mesh);
  });
  ut.updateMatrixWorld(true);
  return ut;
}

/** Skon som en fil för iPhones egen kameravisare. Görs i telefonen, så ingenting skickas i väg. */
export async function usdz(sko: Rumssko): Promise<Blob> {
  const { USDZExporter } = await import("three/addons/exporters/USDZExporter.js");
  const data = await new USDZExporter().parseAsync(forIphone(sko.grupp), { maxTextureSize: 1024, quickLookCompatible: true });
  return new Blob([data as unknown as BlobPart], { type: "model/vnd.usdz+zip" });
}

export interface Rum {
  storlek: (inreMm: number) => void;
  /** Lyfter skon igen, så att den kan ställas på ett nytt ställe. */
  lyft: () => void;
  stang: () => void;
}

/**
 * Öppnar kameran på Android och ställer skon på golvet. Måste anropas direkt i trycket, annars säger telefonen nej.
 * `ovanpa` är knapparna som ligger över kamerabilden.
 */
export async function oppnaRummet(sko: Rumssko, ovanpa: HTMLElement, sager: { letar: () => void; hittat: () => void; star: () => void; slut: () => void }): Promise<Rum> {
  const session = await navigator.xr!.requestSession("immersive-ar", { requiredFeatures: ["hit-test"], optionalFeatures: ["dom-overlay"], domOverlay: { root: ovanpa } });
  const renderare = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderare.setPixelRatio(devicePixelRatio);
  renderare.toneMapping = THREE.NeutralToneMapping;
  renderare.shadowMap.enabled = true;
  renderare.shadowMap.type = THREE.PCFShadowMap;
  renderare.xr.enabled = true;
  renderare.xr.setReferenceSpaceType("local");

  const scen = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderare);
  const rum = new RoomEnvironment();
  scen.environment = pmrem.fromScene(rum, 0.03).texture;
  scen.environmentIntensity = 0.75;
  const plats = new THREE.Group();
  const sol = new THREE.DirectionalLight(0xfff6ea, 1.9);
  sol.position.set(-0.5, 1.2, 0.5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.radius = 7;
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.001;
  Object.assign(sol.shadow.camera, { left: -0.3, right: 0.3, top: 0.3, bottom: -0.3, near: 0.3, far: 2.4 });
  const golv = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.ShadowMaterial({ opacity: 0.38 }));
  golv.rotation.x = -Math.PI / 2;
  golv.receiveShadow = true;
  sko.grupp.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
  sko.grupp.rotation.y = 0;
  plats.add(sko.grupp, golv, sol, sol.target);
  plats.visible = false;
  scen.add(plats);

  const kamera = new THREE.PerspectiveCamera();
  const fran = await session.requestReferenceSpace("viewer");
  const traffkalla = await session.requestHitTestSource!({ space: fran });
  await renderare.xr.setSession(session);

  let star = false, hittat = false, vrid = 0, vridMal = 0, forsta = true, forra = 0;
  const mal = new THREE.Vector3(), ogon = new THREE.Vector3(), matris = new THREE.Matrix4();
  sager.letar();

  session.addEventListener("select", () => { if (hittat && !star) { star = true; sager.star(); } });
  let finger: number | null = null;
  const ner = (e: PointerEvent) => { if (!(e.target as Element).closest("button")) finger = e.clientX; };
  const drag = (e: PointerEvent) => { if (finger !== null) { vridMal += (e.clientX - finger) * 0.011; finger = e.clientX; } };
  const upp = () => { finger = null; };
  const knapp = (e: Event) => { if ((e.target as Element).closest?.("button")) e.preventDefault(); };
  ovanpa.addEventListener("pointerdown", ner);
  ovanpa.addEventListener("pointermove", drag);
  ovanpa.addEventListener("pointerup", upp);
  ovanpa.addEventListener("pointercancel", upp);
  ovanpa.addEventListener("beforexrselect", knapp);

  renderare.setAnimationLoop((t: number, ruta?: XRFrame) => {
    const dt = Math.min(0.1, (t - forra) / 1000);
    forra = t;
    const bas = renderare.xr.getReferenceSpace();
    if (ruta && bas && !star) {
      const traff = traffkalla ? ruta.getHitTestResults(traffkalla)[0]?.getPose(bas) : undefined;
      if (traff) {
        matris.fromArray(traff.transform.matrix);
        mal.setFromMatrixPosition(matris);
        if (forsta) {
          /* Skon vänder långsidan mot den som tittar. */
          renderare.xr.getCamera().getWorldPosition(ogon);
          vrid = vridMal = Math.atan2(ogon.x - mal.x, ogon.z - mal.z) + 0.35;
          plats.position.copy(mal);
          forsta = false;
        }
        if (!hittat) { hittat = true; sager.hittat(); }
        plats.visible = true;
      }
    }
    /* Följer efter mjukt, så att skon inte darrar med handen. */
    plats.position.lerp(mal, 1 - Math.exp(-dt * 14));
    vrid += (vridMal - vrid) * (1 - Math.exp(-dt * 16));
    plats.rotation.y = vrid;
    renderare.render(scen, kamera);
  });

  session.addEventListener("end", () => {
    renderare.setAnimationLoop(null);
    ovanpa.removeEventListener("pointerdown", ner);
    ovanpa.removeEventListener("pointermove", drag);
    ovanpa.removeEventListener("pointerup", upp);
    ovanpa.removeEventListener("pointercancel", upp);
    ovanpa.removeEventListener("beforexrselect", knapp);
    plats.remove(sko.grupp);
    scen.environment?.dispose();
    pmrem.dispose();
    rum.dispose();
    renderare.dispose();
    sager.slut();
  });

  return {
    storlek: sko.storlek,
    lyft: () => { star = false; hittat = false; sager.letar(); },
    stang: () => void session.end().catch(() => {}),
  };
}
