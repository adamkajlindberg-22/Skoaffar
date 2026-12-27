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
type Plats = (typeof NAMN)[number];

export interface Filmduk {
  ruta: (plats: "f0" | "f1" | "fa" | "fz", bild: ImageBitmap) => void;
  detalj: (plats: "da" | "dz", bild: ImageBitmap | null) => void;
  rita: (mellan: number, utsnitt: [number, number, number, number]) => void;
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
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uMellan = u("mellan"), uUtsnitt = u("utsnitt"), uHar = u("har"), uMatt = u("matt");
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const skarpa = gl.getExtension("EXT_texture_filter_anisotropic");
  const texturer = {} as Record<Plats, WebGLTexture>;
  NAMN.forEach((n, i) => {
    texturer[n] = gl.createTexture()!;
    gl.uniform1i(u(n), i);
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, texturer[n]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    const detalj = n[0] === "d";
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, detalj ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (detalj && skarpa) gl.texParameterf(gl.TEXTURE_2D, skarpa.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  });
  const lagg = (n: Plats, bild: ImageBitmap) => {
    gl.activeTexture(gl.TEXTURE0 + NAMN.indexOf(n));
    gl.bindTexture(gl.TEXTURE_2D, texturer[n]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, bild);
  };
  const har = { da: 0, dz: 0, fa: 0, fz: 0 };

  return {
    ruta: (n, bild) => { if (n === "fa" || n === "fz") har[n] = 1; lagg(n, bild); gl.uniform2f(uMatt, bild.width, bild.height); },
    detalj: (n, bild) => {
      har[n] = bild ? 1 : 0;
      if (!bild) { har[n === "da" ? "fa" : "fz"] = 0; return; }
      lagg(n, bild);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    rita: (mellan, utsnitt) => {
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform1f(uMellan, mellan);
      gl.uniform4f(uUtsnitt, ...utsnitt);
      /* Detaljen är skillnaden mellan fotot och filmens egen ruta. Båda måste finnas. */
      gl.uniform2f(uHar, har.da * har.fa, har.dz * har.fz);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    stang: () => {
      NAMN.forEach((n) => gl.deleteTexture(texturer[n]));
      gl.deleteProgram(prog);
    },
  };
}
