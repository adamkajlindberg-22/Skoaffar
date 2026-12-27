// Kardua 3D: rå-GLB från Blender -> färdig modell med PBR-material, WebP-texturer och meshopt.
//   node packa.mjs ra.glb material.json ut.glb
import { readFileSync } from "node:fs";
import { Logger, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP, EXTMeshoptCompression, KHRMaterialsSpecular, KHRTextureTransform } from "@gltf-transform/extensions";
import { dedup, prune, quantize, reorder } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const [ra, specfil, ut] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR)).registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const spec = JSON.parse(readFileSync(specfil, "utf8"));
const dok = await io.read(ra);
const rot = dok.getRoot();
const scen = rot.listScenes()[0];

// "ovandel__stygn" blir ett extra lager i noden "ovandel"
for (const nod of rot.listNodes()) {
  const [bas, del] = nod.getName().split("__");
  if (!del) continue;
  const mal = rot.listNodes().find((n) => n.getName() === bas);
  for (const p of nod.getMesh().listPrimitives()) mal.getMesh().addPrimitive(p);
  nod.dispose();
}

dok.createExtension(EXTTextureWebP).setRequired(true);
const transform = dok.createExtension(KHRTextureTransform);
const spekular = dok.createExtension(KHRMaterialsSpecular);
const texturer = new Map();
const textur = (fil) => {
  if (!fil) return null;
  if (!texturer.has(fil)) texturer.set(fil, dok.createTexture(fil.split("/").pop().replace(".webp", "")).setMimeType("image/webp").setImage(readFileSync(fil)));
  return texturer.get(fil);
};

for (const nod of rot.listNodes()) {
  const mesh = nod.getMesh();
  if (!mesh) continue;
  mesh.setName(nod.getName());
  for (const p of mesh.listPrimitives()) {
    const s = spec[p.getMaterial()?.getName()] ?? spec.standard;
    const m = dok.createMaterial(p.getMaterial()?.getName() ?? "material").setBaseColorFactor([...s.farg, s.alfa ?? 1]).setAlphaMode(s.alfa ? "BLEND" : "OPAQUE").setMetallicFactor(s.metall ?? 0).setRoughnessFactor(s.grov ?? 1).setDoubleSided(!!s.dubbel);
    if (s.spekular !== undefined) m.setExtension("KHR_materials_specular", spekular.createSpecular().setSpecularFactor(s.spekular));
    p.setMaterial(m);
    const uv = p.getAttribute("TEXCOORD_0");
    const harTextur = s.ton || s.normal || s.orm;
    if (!harTextur) { if (uv) p.setAttribute("TEXCOORD_0", null); continue; }
    // UV i mm -> 0..1 så att den kan lagras i 16 bitar; skalan läggs på texturen i stället
    const a = Float32Array.from(uv.getArray());
    const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
    for (let i = 0; i < a.length; i++) { lo[i % 2] = Math.min(lo[i % 2], a[i]); hi[i % 2] = Math.max(hi[i % 2], a[i]); }
    const hel = !!s.hel;
    const vidd = hel ? [1, 1] : [hi[0] - lo[0], hi[1] - lo[1]];
    if (hel) lo.fill(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.min(1, Math.max(0, (a[i] - lo[i % 2]) / vidd[i % 2]));
    p.setAttribute("TEXCOORD_0", uv.clone().setArray(a));
    const info = (t) => {
      t.setWrapS(10497).setWrapT(10497);
      if (!hel) t.setExtension("KHR_texture_transform", transform.createTransform().setScale([vidd[0] / s.ruta[0], vidd[1] / s.ruta[1]]));
    };
    if (s.ton) { m.setBaseColorTexture(textur(s.ton)); info(m.getBaseColorTextureInfo()); }
    if (s.normal) { m.setNormalTexture(textur(s.normal)).setNormalScale(s.normalskala ?? 1); info(m.getNormalTextureInfo()); }
    if (s.orm) {
      m.setMetallicRoughnessTexture(textur(s.orm)).setMetallicFactor(0).setRoughnessFactor(Math.min(1, (s.grov ?? 1) * 1));
      info(m.getMetallicRoughnessTextureInfo());
    }
  }
}

await dok.transform(
  prune({ keepAttributes: true, keepLeaves: false }),
  dedup(),
  reorder({ encoder: MeshoptEncoder, level: "high", target: "size" }),
  quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14, quantizeColor: 8 }),
);
dok.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
rot.getAsset().generator = "Kardua 3d/glb.py";
rot.getAsset().copyright = "Kardua";
scen.setName("sko");
await io.write(ut, dok);

let trianglar = 0, horn = 0;
for (const m of rot.listMeshes()) for (const p of m.listPrimitives()) { trianglar += p.getIndices().getCount() / 3; horn += p.getAttribute("POSITION").getCount(); }
console.log(JSON.stringify({ noder: rot.listNodes().map((n) => n.getName()), trianglar, horn, texturer: rot.listTextures().map((t) => `${t.getName()} ${Math.round(t.getImage().byteLength / 1024)}k`) }));
