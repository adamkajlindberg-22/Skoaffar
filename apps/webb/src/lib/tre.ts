"use client";

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { dampaSnore } from "./stall";
import { varm } from "./varm";

export type Lage = "dag" | "rontgen";
export interface Skovy {
  lage: (l: Lage) => void;
  isar: (v: number) => void;
  snurra: (rad: number) => void;
  /** Hur lång foten är jämfört med skon inuti. 1 är lika långa. Foten växer från hälen. */
  fot: (kvot: number) => void;
  stang: () => void;
}

/** Ordningen lagren lyfts i, nerifrån och upp. */
const LYFT: Record<string, number> = { yttersula: -0.9, innersula: -0.35, foder: 0.3, ovandel: 0.3, hal: 0.3, plos: 1.1, snoren: 1.75 };

/** Modellerna är gjorda så här: en fot på 267 mm i en sko som är 280 mm inuti. */
const MODELLKVOT = 267 / 280;

/** Genomlysning i 3D: kanterna lyser där materialet är tjockast sett från kameran, som på en riktig röntgenplåt. */
const genomlyst = (farg: number, styrka: number, kant: number) =>
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { farg: { value: new THREE.Color(farg) }, styrka: { value: styrka }, kant: { value: kant } },
    vertexShader: "varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform vec3 farg; uniform float styrka; uniform float kant; varying vec3 n; varying vec3 v; void main(){ float r = pow(1. - abs(dot(normalize(n), normalize(v))), kant); gl_FragColor = vec4(farg * (r * styrka + styrka * .07), 1.); }",
  });

/** Skon i 3D. Ritas bara om när något ändras, så den kostar inget batteri när den står still. */
export async function skapaSkovy(duk: HTMLCanvasElement, adress: string, borja: Lage, { fotfil = "fot", golvlinje }: { fotfil?: string; /** Var golvet möter väggen bakom skon, i procent av höjden. */ golvlinje?: (y: number) => void } = {}): Promise<Skovy> {
  const renderare = new THREE.WebGLRenderer({ canvas: duk, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderare.toneMapping = THREE.NeutralToneMapping;
  renderare.toneMappingExposure = 1;
  renderare.shadowMap.enabled = true;
  renderare.shadowMap.type = THREE.PCFShadowMap;

  const scen = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderare);
  const rum = new RoomEnvironment();
  const ljus = pmrem.fromScene(rum, 0.03).texture;
  scen.environment = ljus;
  scen.environmentIntensity = 0.55;
  const sol = new THREE.DirectionalLight(0xfff3e2, 3.4);
  sol.position.set(-2.4, 3.6, 2.2);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.radius = 5;
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.004;
  scen.add(sol);

  /* Himmelsljuset rakt uppifrån ger den mjuka mörka kanten där sulan möter golvet. */
  const himmel = new THREE.DirectionalLight(0xdfe6ff, 0.45);
  himmel.position.set(0, 5, 0.01);
  himmel.castShadow = true;
  himmel.shadow.mapSize.set(1024, 1024);
  himmel.shadow.radius = 16;
  himmel.shadow.bias = -0.0006;
  scen.add(himmel);
  for (const l of [sol, himmel]) { Object.assign(l.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 9 }); l.shadow.camera.updateProjectionMatrix(); }

  const kamera = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
  const ladda = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [sko, fot] = await Promise.all([ladda.loadAsync(adress), ladda.loadAsync(`/3d/${fotfil}.glb`).catch(() => null)]);

  /* Alla modeller görs lika stora: skon är 2 enheter lång och står på golvet i mitten. */
  const grupp = new THREE.Group();
  const modell = sko.scene;
  const lada = new THREE.Box3().setFromObject(modell);
  const mitt = lada.getCenter(new THREE.Vector3());
  const matt = lada.getSize(new THREE.Vector3());
  const skala = 2 / Math.max(matt.x, matt.z);
  grupp.scale.setScalar(skala);
  modell.position.set(-mitt.x, -lada.min.y, -mitt.z);
  grupp.add(modell);
  if (fot) {
    fot.scene.position.copy(modell.position);
    fot.scene.visible = false;
    grupp.add(fot.scene);
  }
  scen.add(grupp);

  /* Hälen är den punkt som står still när foten får en annan längd. */
  const hal = new THREE.Vector3();
  if (fot) {
    const f = new THREE.Box3().setFromObject(fot.scene);
    let ben: THREE.Object3D | undefined;
    fot.scene.traverse((o) => { if (o.name.toLowerCase().startsWith("halben")) ben ??= o; });
    const m = ben ? new THREE.Box3().setFromObject(ben).getCenter(new THREE.Vector3()) : f.min;
    grupp.updateMatrixWorld(true);
    hal.set(m.x < (f.min.x + f.max.x) / 2 ? f.min.x : f.max.x, f.min.y, (f.min.z + f.max.z) / 2);
    fot.scene.parent!.worldToLocal(hal).sub(fot.scene.position);
  }

  const golv = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ color: 0x050f33, opacity: 0.26 }));
  golv.rotation.x = -Math.PI / 2;
  golv.receiveShadow = true;
  scen.add(golv);

  const skoglas = genomlyst(0x4f7bff, 0.62, 2.1);
  const sulglas = genomlyst(0x7fa6ff, 0.5, 1.5);
  const metall = genomlyst(0xf6f7f5, 1.5, 0.6);
  const ben = genomlyst(0xdfe9ff, 0.95, 1.05);
  const mjuk = genomlyst(0x5f86ff, 0.35, 2.4);
  const original = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  const lager: { del: THREE.Object3D; y: number; lyft: number }[] = [];
  const namnAv = (o: THREE.Object3D | null): string => (!o ? "" : Object.keys(LYFT).find((k) => o.name.toLowerCase().startsWith(k)) ?? namnAv(o.parent));
  modell.traverse((o) => {
    const eget = Object.keys(LYFT).find((k) => o.name.toLowerCase().startsWith(k));
    if (eget && !namnAv(o.parent)) lager.push({ del: o, y: o.position.y, lyft: LYFT[eget]! * matt.y * 0.62 });
    if (o instanceof THREE.Mesh) {
      original.set(o, o.material as THREE.Material);
      o.castShadow = o.receiveShadow = true;
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) { if (m.map) m.map.anisotropy = renderare.capabilities.getMaxAnisotropy(); dampaSnore(m); }
    }
  });
  fot?.scene.traverse((o) => { if (o instanceof THREE.Mesh) o.material = /hud|mjuk|skin/i.test(o.name) ? mjuk : ben; });

  let vinkel = -0.52, hojd = 0.24, malVinkel = vinkel, malHojd = hojd, fart = 0, isarNu = 0, isarMal = 0, fotNu = 1, fotMal = 1, id = 0, slut = false, redo = false;

  const vagg = new THREE.Vector3();
  const stall = () => {
    const hog = matt.y * skala;
    const d = Math.max(4.9, 5.6 / Math.max(kamera.aspect, 0.62)) * (1 + isarNu * (0.26 + hog * 0.34));
    const y = matt.y * skala * 0.42;
    kamera.position.set(0, y + Math.sin(hojd) * d, Math.cos(hojd) * d);
    kamera.lookAt(0, y + 0.16 + isarNu * matt.y * skala * 0.72, 0);
    if (golvlinje) {
      kamera.updateMatrixWorld();
      golvlinje((1 - vagg.set(0, 0, -2.4).project(kamera).y) / 2);
    }
    /* Skon vrids, inte kameran. Då kommer solen alltid från samma håll som i fotot bakom. */
    grupp.rotation.y = -vinkel;
    for (const l of lager) l.del.position.y = l.y + l.lyft * isarNu;
    modell.position.y = -lada.min.y + isarNu * matt.y * 0.62;
    if (fot) {
      fot.scene.scale.setScalar(fotNu);
      fot.scene.position.set(-mitt.x, -lada.min.y, -mitt.z).addScaledVector(hal, 1 - fotNu);
    }
  };
  const rita = () => {
    id = 0;
    if (slut || !redo) return;
    malVinkel += fart;
    fart *= 0.94;
    vinkel += (malVinkel - vinkel) * 0.16;
    hojd += (malHojd - hojd) * 0.16;
    isarNu += (isarMal - isarNu) * 0.12;
    fotNu += (fotMal - fotNu) * 0.14;
    stall();
    renderare.render(scen, kamera);
    if (Math.abs(malVinkel - vinkel) + Math.abs(malHojd - hojd) + Math.abs(isarMal - isarNu) + Math.abs(fotMal - fotNu) * 4 + Math.abs(fart) > 0.0006) begar();
  };
  const begar = () => { id ||= requestAnimationFrame(rita); };

  const ro = new ResizeObserver(() => {
    const { clientWidth: b, clientHeight: h } = duk;
    if (!b || !h) return;
    renderare.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderare.setSize(b, h, false);
    kamera.aspect = b / h;
    kamera.updateProjectionMatrix();
    begar();
  });
  ro.observe(duk);

  let forra: { x: number; y: number } | null = null;
  const ner = (e: PointerEvent) => { forra = { x: e.clientX, y: e.clientY }; fart = 0; duk.setPointerCapture(e.pointerId); };
  const flytta = (e: PointerEvent) => {
    if (!forra) return;
    const dx = (e.clientX - forra.x) / duk.clientWidth;
    malVinkel -= dx * 5;
    fart = -dx * 1.1;
    malHojd = Math.min(0.62, Math.max(0.05, malHojd + ((e.clientY - forra.y) / duk.clientHeight) * 2.2));
    forra = { x: e.clientX, y: e.clientY };
    begar();
  };
  const upp = () => { forra = null; begar(); };
  duk.addEventListener("pointerdown", ner);
  duk.addEventListener("pointermove", flytta);
  duk.addEventListener("pointerup", upp);
  duk.addEventListener("pointercancel", upp);

  const lage = (l: Lage) => {
    const r = l === "rontgen";
    for (const [del, mat] of original) {
      const n = `${namnAv(del)} ${del.name}`.toLowerCase();
      del.material = !r ? mat : /\bhal|snor|metall|oljett|ogla/.test(n) ? metall : /sula/.test(n) ? sulglas : skoglas;
    }
    if (fot) fot.scene.visible = r;
    golv.visible = !r;
    renderare.toneMapping = r ? THREE.NoToneMapping : THREE.NeutralToneMapping;
    begar();
  };
  lage(borja);
  await varm(renderare, scen, kamera, () => slut);
  redo = true;
  rita();
  /* Det andra läget byggs klart i bakgrunden, så att bytet går direkt. */
  const annat = borja === "dag" ? "rontgen" : "dag";
  lage(annat);
  renderare.compile(scen, kamera);
  lage(borja);

  return {
    lage,
    isar: (v) => { isarMal = v; begar(); },
    snurra: (rad) => { malVinkel += rad; begar(); },
    fot: (kvot) => { fotMal = kvot / MODELLKVOT; begar(); },
    stang: () => {
      slut = true;
      cancelAnimationFrame(id);
      ro.disconnect();
      duk.removeEventListener("pointerdown", ner);
      duk.removeEventListener("pointermove", flytta);
      duk.removeEventListener("pointerup", upp);
      duk.removeEventListener("pointercancel", upp);
      scen.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat() as THREE.Material[]) m.dispose(); } });
      for (const m of original.values()) for (const x of [m].flat() as THREE.MeshStandardMaterial[]) { x.map?.dispose(); x.normalMap?.dispose(); x.roughnessMap?.dispose(); x.dispose(); }
      ljus.dispose();
      pmrem.dispose();
      rum.dispose();
      renderare.dispose();
    },
  };
}
