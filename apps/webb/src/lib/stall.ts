"use client";

import { ovanifran } from "@kardua/design";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Fotoljus } from "./ljus";
import { varm } from "./varm";

/** Var skon står i fotot. x och y är delar av bilden, storlek är skons längd som del av bildens bredd. */
export interface Lage {
  x: number;
  y: number;
  storlek: number;
  /** Radianer. 0 är rakt från sidan med tån åt höger. */
  vrid: number;
  /** Hur högt uppifrån fotot är taget, i radianer. */
  luta: number;
  /** Varifrån ljuset kommer i fotot, -1 är vänster och 1 är höger. */
  sol: number;
  /** Motljus: solen står bakom skon och lågt, så att skuggan faller mot kameran. */
  motljus?: boolean;
  par: boolean;
}

export interface Stallvy {
  byt: (adress: string) => Promise<void>;
  stall: (l: Lage) => void;
  ljus: (l: Fotoljus) => void;
  /** Ritar skon i valfri storlek, för bilden som sparas. */
  rita: (bredd: number, hojd: number) => HTMLCanvasElement;
  stang: () => void;
}

const SKUGGA = 0x0a0a0c;

/** De blå snörena är målade i skärmens blå. I ett foto är vaxad bomull mörkare. */
export function dampaSnore(m: THREE.MeshStandardMaterial) {
  if (m.color && m.color.b > 0.5 && m.color.r < 0.1) m.color.setRGB(0.024, 0.062, m.color.b * 0.48);
}

/** Den mörka kanten där sulan möter marken. Utan den ser skon ut att sväva. Ritas av sulans form, tätt intill och mjukt runt om. */
function kontaktskugga(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d")!;
  const form = new Path2D(ovanifran.yttre);
  const skala = 760 / ovanifran.skolangd;
  /* Formen ritas utanför duken, så att bara dess suddiga skugga syns. Filter för oskärpa saknas i Safari. */
  for (const [oskarpa, styrka] of [[12, 0.72], [34, 0.38], [84, 0.26]] as const) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.shadowColor = `rgba(255, 255, 255, ${styrka})`;
    g.shadowBlur = oskarpa;
    g.shadowOffsetX = 2000;
    g.setTransform(skala, 0, 0, skala, 132 - 2000, 256);
    g.fill(form);
  }
  const bild = new THREE.CanvasTexture(c);
  bild.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry((2 * 1024) / 760, (2 * 512) / 760), new THREE.MeshBasicMaterial({ map: bild, transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.003;
  return m;
}

/** En sko i 3D ovanpå ett foto. Allt räknas i webbläsaren, så fotot lämnar den aldrig. */
export function skapaStall(duk: HTMLCanvasElement): Stallvy {
  const renderare = new THREE.WebGLRenderer({ canvas: duk, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderare.toneMapping = THREE.NeutralToneMapping;
  renderare.shadowMap.enabled = true;
  renderare.shadowMap.type = THREE.PCFShadowMap;

  const scen = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderare);
  const rum = new RoomEnvironment();
  scen.environment = pmrem.fromScene(rum, 0.03).texture;

  const sol = new THREE.DirectionalLight(0xffffff, 3);
  const himmel = new THREE.DirectionalLight(0xffffff, 0.5);
  himmel.position.set(0, 5, 0.01);
  for (const [l, storlek, radie] of [[sol, 2048, 5], [himmel, 1024, 14]] as const) {
    l.castShadow = true;
    l.shadow.mapSize.set(storlek, storlek);
    l.shadow.radius = radie;
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.004;
    Object.assign(l.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 11 });
    l.shadow.camera.updateProjectionMatrix();
    scen.add(l);
  }
  const skugga = new THREE.ShadowMaterial({ color: SKUGGA, opacity: 0.5 });
  const golv = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), skugga);
  golv.rotation.x = -Math.PI / 2;
  golv.receiveShadow = true;
  scen.add(golv);

  const kamera = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
  const AVSTAND = 6.4;
  const plats = new THREE.Group();
  scen.add(plats);
  const ladda = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

  const kontakt = [kontaktskugga()];
  kontakt.push(new THREE.Mesh(kontakt[0]!.geometry, kontakt[0]!.material));
  kontakt[1]!.rotation.x = -Math.PI / 2;
  kontakt[1]!.position.y = 0.003;
  kontakt[1]!.scale.y = -1;
  plats.add(...kontakt);

  let skor: THREE.Object3D[] = [];
  let bredd = 0.7;
  let nu: Lage = { x: 0.5, y: 0.6, storlek: 0.4, vrid: 0, luta: 0.2, sol: -0.6, par: true };
  let id = 0, slut = false, redo = false, senast = 0;

  const slang = (o: THREE.Object3D) => o.traverse((d) => {
    if (!(d instanceof THREE.Mesh)) return;
    d.geometry.dispose();
    for (const m of [d.material].flat() as THREE.MeshStandardMaterial[]) { m.map?.dispose(); m.normalMap?.dispose(); m.roughnessMap?.dispose(); m.dispose(); }
  });

  const rikta = (b: number, h: number) => {
    const { x, y, storlek, vrid, luta, sol: s, motljus, par } = nu;
    kamera.aspect = b / h;
    kamera.position.set(0, Math.sin(luta) * AVSTAND, Math.cos(luta) * AVSTAND);
    kamera.lookAt(0, 0, 0);
    /* Skon är två enheter lång. Zoomen gör den så stor i fotot som kunden har valt, och utsnittet flyttar den dit den ska stå. */
    const syns = 2 * AVSTAND * Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2)) * kamera.aspect;
    kamera.zoom = (storlek * syns) / 2;
    kamera.setViewOffset(b, h, (0.5 - x) * b, (0.5 - y) * h, b, h);
    kamera.updateProjectionMatrix();
    plats.rotation.y = vrid;
    skor.forEach((sko, i) => {
      sko.visible = i === 0 || par;
      sko.position.z = par ? (i ? -1 : 1) * bredd * 0.56 : 0;
      sko.position.x = par ? (i ? -0.1 : 0.06) : 0;
      sko.rotation.y = par ? (i ? 1 : -1) * 0.05 : 0;
      const k = kontakt[i]!;
      k.visible = sko.visible;
      k.position.x = sko.position.x;
      k.position.z = sko.position.z;
      k.rotation.z = sko.rotation.y;
    });
    if (motljus) sol.position.set(s * 4, 2.3, -3);
    else sol.position.set(s * 4.2, 3.4, 2.2);
  };
  const rita = () => {
    id = 0;
    if (slut || !redo || !duk.clientWidth || !duk.clientHeight) return;
    rikta(duk.clientWidth, duk.clientHeight);
    renderare.render(scen, kamera);
  };
  const begar = () => { id ||= requestAnimationFrame(rita); };

  const ro = new ResizeObserver(() => {
    if (!duk.clientWidth || !duk.clientHeight) return;
    renderare.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderare.setSize(duk.clientWidth, duk.clientHeight, false);
    begar();
  });
  ro.observe(duk);

  return {
    byt: async (adress) => {
      const min = ++senast;
      const { scene } = await ladda.loadAsync(adress);
      if (slut || min !== senast) { slang(scene); return; }
      const lada = new THREE.Box3().setFromObject(scene);
      const mitt = lada.getCenter(new THREE.Vector3());
      const matt = lada.getSize(new THREE.Vector3());
      const skala = 2 / Math.max(matt.x, matt.z);
      bredd = Math.min(matt.x, matt.z) * skala;
      scene.position.set(-mitt.x, -lada.min.y, -mitt.z);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.castShadow = o.receiveShadow = true;
        for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) {
          if (m.map) m.map.anisotropy = renderare.capabilities.getMaxAnisotropy();
          dampaSnore(m);
        }
      });
      const hoger = new THREE.Group();
      hoger.add(scene);
      hoger.scale.setScalar(skala);
      /* Den andra skon är samma modell, spegelvänd. */
      const vanster = new THREE.Group();
      vanster.add(scene.clone());
      vanster.scale.set(skala, skala, -skala);
      /* Den nya skon görs klar vid sidan av, så att den gamla står kvar tills bytet går på en bild. */
      hoger.visible = vanster.visible = false;
      plats.add(hoger, vanster);
      await varm(renderare, scen, kamera, () => slut || min !== senast);
      if (slut) return;
      if (min !== senast) { plats.remove(hoger, vanster); slang(hoger); return; }
      for (const s of skor) plats.remove(s);
      if (skor[0]) slang(skor[0]);
      skor = [hoger, vanster];
      redo = true;
      rita();
    },
    stall: (l) => { nu = l; begar(); },
    ljus: ({ rgb, ljus }) => {
      const topp = Math.max(...rgb, 0.001);
      const ton = new THREE.Color(...(rgb.map((k) => 0.55 + 0.45 * (k / topp)) as [number, number, number]));
      renderare.toneMappingExposure = 0.47 + ljus * 0.5;
      /* Skuggan tar färg av golvet, som i verkligheten. */
      skugga.color.setRGB(...(rgb.map((k) => k * 0.05) as [number, number, number]));
      kontakt[0]!.material.color.setRGB(...(rgb.map((k) => 0.002 + k * 0.035) as [number, number, number]));
      sol.color.copy(ton);
      himmel.color.copy(ton);
      sol.intensity = 1.6 + ljus * 2.2;
      scen.environmentIntensity = 0.75;
      skugga.opacity = Math.min(0.62, 0.34 + ljus * 0.4);
      begar();
    },
    rita: (b, h) => {
      const kvot = renderare.getPixelRatio();
      renderare.setPixelRatio(1);
      /* Mindre bilder räknas i dubbel storlek och krymps, så att kanter och skuggor blir lena. */
      const tatt = Math.max(b, h) <= 2400 ? 2 : 1;
      renderare.setSize(b * tatt, h * tatt, false);
      rikta(b, h);
      renderare.render(scen, kamera);
      const ut = document.createElement("canvas");
      ut.width = b;
      ut.height = h;
      const g = ut.getContext("2d")!;
      g.imageSmoothingQuality = "high";
      g.drawImage(duk, 0, 0, b, h);
      renderare.setPixelRatio(kvot);
      renderare.setSize(duk.clientWidth, duk.clientHeight, false);
      rita();
      return ut;
    },
    stang: () => {
      slut = true;
      cancelAnimationFrame(id);
      ro.disconnect();
      if (skor[0]) slang(skor[0]);
      kontakt[0]!.geometry.dispose();
      kontakt[0]!.material instanceof THREE.MeshBasicMaterial && kontakt[0]!.material.map?.dispose();
      golv.geometry.dispose();
      skugga.dispose();
      scen.environment?.dispose();
      pmrem.dispose();
      rum.dispose();
      renderare.dispose();
    },
  };
}
