/**
 * Ritar en filmruta i skärmens fulla upplösning.
 *
 * Kameran står stilla i filmerna, så de finaste detaljerna finns redan i stillbilden före och efter.
 * Bildrutan ger ljus, färg och rörelse. Två små masker under rutan säger hur mycket av vardera
 * stillbildens detaljer som ska läggas tillbaka i varje punkt. Se bildverkstad/film.py.
 */
const HORN = `#version 300 es
in vec2 p; uniform vec4 utsnitt; out vec2 uv;
void main(){ uv = vec2(p.x, 1. - p.y) * utsnitt.xy + utsnitt.zw; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

const PUNKT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 ut;
uniform sampler2D f0, f1, fa, fz, da, dz;
uniform float mellan; uniform vec2 har; uniform vec2 matt;
const float DEL = .8;
vec3 ruta(sampler2D t){ return texture(t, vec2(uv.x, min(uv.y * DEL, DEL - .75 / matt.y))).rgb; }
float mask(sampler2D t, float s){
  vec2 k = vec2(.75 / matt.x, .75 / matt.y);
  return texture(t, vec2(clamp(uv.x * .5, k.x, .5 - k.x) + s * .5, clamp(DEL + uv.y * (1. - DEL), DEL + k.y, 1. - k.y))).g;
}
float brus(vec2 q){ return fract(52.9829189 * fract(dot(q, vec2(.06711056, .00583715)))); }
void main(){
  vec3 f = mix(ruta(f0), ruta(f1), mellan);
  float a = mix(mask(f0, 0.), mask(f1, 0.), mellan) * har.x;
  float z = mix(mask(f0, 1.), mask(f1, 1.), mellan) * har.y;
  if (har.x > 0.) f += (texture(da, uv).rgb - ruta(fa)) * a;
  if (har.y > 0.) f += (texture(dz, uv).rgb - ruta(fz)) * z;
  ut = vec4(f + (brus(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

const NAMN = ["f0", "f1", "fa", "fz", "da", "dz"] as const;
type Detalj = "da" | "dz";

export interface Filmduk {
  /** Sant när bildrutan redan ligger på grafikkortet. */
  har: (i: number) => boolean;
  /** Lägger en bildruta på grafikkortet. Görs en i taget mellan bilderna, så att skrollen aldrig väntar. */
  lagg: (i: number, bild: ImageBitmap) => void;
  /** Släpper rutorna som inte behövs. Platsen används igen till nästa ruta. */
  gallra: (behovs: (i: number) => boolean) => void;
  /** Den ruta på grafikkortet som ligger närmast, eller -1. */
  narmast: (lage: number) => number;
  detalj: (plats: Detalj, bild: ImageBitmap | null) => void;
  /** Ritar ruta a, tonad mot ruta b. Första och sista rutan är jämförelsen för detaljerna. */
  rita: (a: number, b: number, mellan: number, sista: number, utsnitt: [number, number, number, number]) => void;
  /** Glömmer allt, när filmen byter format. */
  tom: () => void;
  /** Falskt när grafikkortet inte klarade av programmet. */
  gar: () => boolean;
  stang: () => void;
}

export function skapaFilmduk(c: HTMLCanvasElement): Filmduk | null {
  const gl = c.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [typ, kod] of [[gl.VERTEX_SHADER, HORN], [gl.FRAGMENT_SHADER, PUNKT]] as const) {
    const s = gl.createShader(typ)!;
    gl.shaderSource(s, kod);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const skarpa = gl.getExtension("EXT_texture_filter_anisotropic");

  /* Programmet byggs i bakgrunden medan bildrutorna hämtas. Vi frågar efter det först när den första ska ritas. */
  let plats: Record<"mellan" | "utsnitt" | "har" | "matt", WebGLUniformLocation | null> | null = null;
  let trasig = false;
  const gar = () => {
    if (plats || trasig) return !trasig;
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { trasig = true; return false; }
    gl.useProgram(prog);
    const p = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    NAMN.forEach((n, i) => gl.uniform1i(gl.getUniformLocation(prog, n), i));
    const u = (n: string) => gl.getUniformLocation(prog, n);
    plats = { mellan: u("mellan"), utsnitt: u("utsnitt"), har: u("har"), matt: u("matt") };
    return true;
  };

  const nyTextur = (detalj: boolean) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, detalj ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (detalj && skarpa) gl.texParameterf(gl.TEXTURE_2D, skarpa.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
  /* En svart punkt står in för det som inte har kommit. */
  gl.activeTexture(gl.TEXTURE0);
  const svart = nyTextur(false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));

  const rutor = new Map<number, WebGLTexture>();
  let lediga: WebGLTexture[] = [];
  let matt: [number, number] = [1, 1];
  const detaljer: Record<Detalj, WebGLTexture | null> = { da: null, dz: null };

  const tom = () => {
    for (const t of [...rutor.values(), ...lediga]) gl.deleteTexture(t);
    rutor.clear();
    lediga = [];
  };

  return {
    gar,
    har: (i) => rutor.has(i),
    lagg: (i, bild) => {
      if (rutor.has(i)) return;
      gl.activeTexture(gl.TEXTURE0);
      const ledig = lediga.pop();
      const t = ledig ?? nyTextur(false);
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (!ledig) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, bild.width, bild.height);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bild);
      matt = [bild.width, bild.height];
      rutor.set(i, t);
    },
    gallra: (behovs) => {
      for (const [i, t] of rutor) if (!behovs(i)) { rutor.delete(i); lediga.push(t); }
    },
    narmast: (lage) => {
      let bast = -1;
      for (const k of rutor.keys()) if (bast < 0 || Math.abs(k - lage) < Math.abs(bast - lage)) bast = k;
      return bast;
    },
    detalj: (n, bild) => {
      if (detaljer[n]) gl.deleteTexture(detaljer[n]);
      detaljer[n] = null;
      if (!bild) return;
      gl.activeTexture(gl.TEXTURE0);
      detaljer[n] = nyTextur(true);
      gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(bild.width, bild.height))) + 1, gl.RGBA8, bild.width, bild.height);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bild);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    rita: (a, b, mellan, sista, utsnitt) => {
      if (!gar()) return;
      const fa = rutor.get(0), fz = rutor.get(sista);
      [rutor.get(a), rutor.get(b), fa, fz, detaljer.da, detaljer.dz].forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t ?? svart);
      });
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform1f(plats!.mellan, mellan);
      gl.uniform2f(plats!.matt, ...matt);
      gl.uniform4f(plats!.utsnitt, ...utsnitt);
      /* Detaljen är skillnaden mellan fotot och filmens egen ruta. Båda måste finnas. */
      gl.uniform2f(plats!.har, detaljer.da && fa ? 1 : 0, detaljer.dz && fz ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    tom,
    stang: () => {
      tom();
      for (const t of [svart, detaljer.da, detaljer.dz]) if (t) gl.deleteTexture(t);
      gl.deleteProgram(prog);
    },
  };
}
