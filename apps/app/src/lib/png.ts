import { unzlibSync } from "fflate";

const BAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/** Skrivs för hand, så att det fungerar lika i alla telefoner. */
export function franBas64(s: string): Uint8Array {
  const rent = s.replace(/^data:[^,]*,/, "").replace(/[^A-Za-z0-9+/]/g, "");
  const ut = new Uint8Array(Math.floor((rent.length * 3) / 4));
  for (let i = 0, n = 0, bitar = 0, varde = 0; i < rent.length; i++) {
    varde = ((varde << 6) | BAS.indexOf(rent[i]!)) & 0xffffff;
    bitar += 6;
    if (bitar >= 8) { bitar -= 8; ut[n++] = (varde >> bitar) & 255; }
  }
  return ut;
}

const paeth = (a: number, b: number, c: number) => {
  const [pa, pb, pc] = [Math.abs(b - c), Math.abs(a - c), Math.abs(a + b - 2 * c)];
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/** Färgerna i en liten PNG, en rad per bildpunkt. null om filen är av en sort vi inte läser. */
export function lasPng(fil: Uint8Array): [number, number, number][] | null {
  if (fil[0] !== 0x89 || fil[1] !== 0x50) return null;
  const tal = (i: number) => ((fil[i]! << 24) | (fil[i + 1]! << 16) | (fil[i + 2]! << 8) | fil[i + 3]!) >>> 0;
  const [bredd, hojd, djup, sort, flatad] = [tal(16), tal(20), fil[24]!, fil[25]!, fil[28]!];
  const kanaler = sort === 2 ? 3 : sort === 6 ? 4 : sort === 0 ? 1 : 0;
  if (!kanaler || (djup !== 8 && djup !== 16) || flatad || bredd * hojd > 65536) return null;
  const delar: Uint8Array[] = [];
  for (let i = 8; i + 8 <= fil.length; ) {
    const langd = tal(i);
    if (String.fromCharCode(...fil.subarray(i + 4, i + 8)) === "IDAT") delar.push(fil.subarray(i + 8, i + 8 + langd));
    i += langd + 12;
  }
  const hel = new Uint8Array(delar.reduce((n, d) => n + d.length, 0));
  delar.reduce((n, d) => { hel.set(d, n); return n + d.length; }, 0);
  const ra = unzlibSync(hel);
  const steg = djup / 8;
  const bpp = kanaler * steg;
  const rad = bredd * bpp;
  const ut: [number, number, number][] = [];
  let forra = new Uint8Array(rad);
  for (let y = 0; y < hojd; y++) {
    const filter = ra[y * (rad + 1)]!;
    const nu = ra.slice(y * (rad + 1) + 1, (y + 1) * (rad + 1));
    for (let x = 0; x < rad; x++) {
      const [a, b, c] = [x < bpp ? 0 : nu[x - bpp]!, forra[x]!, x < bpp ? 0 : forra[x - bpp]!];
      nu[x] = nu[x]! + (filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : filter === 4 ? paeth(a, b, c) : 0);
    }
    for (let x = 0; x < rad; x += bpp) ut.push(kanaler === 1 ? [nu[x]!, nu[x]!, nu[x]!] : [nu[x]!, nu[x + steg]!, nu[x + 2 * steg]!]);
    forra = nu;
  }
  return ut;
}

/** Mitten av varje färg för sig, så att en söm, en knapp eller en glänta i vecket inte drar med sig färgen. */
export function mitten(punkter: readonly (readonly [number, number, number])[]): [number, number, number] {
  const m = (k: 0 | 1 | 2) => punkter.map((p) => p[k]).sort((a, b) => a - b)[punkter.length >> 1] ?? 0;
  return [m(0), m(1), m(2)];
}
