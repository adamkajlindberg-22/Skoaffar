"use client";

/** Steget. Ljudet av ett steg, gjort direkt i webbläsaren utan ljudfiler. Spelas bara när man trycker. */
export type Golv = "kullersten" | "sno" | "tra";

let ctx: AudioContext | null = null;

function brus(c: BaseAudioContext, sek: number): AudioBuffer {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * sek), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

interface Klang { typ: BiquadFilterType; hz: number; q: number; gain: number; tid: number; stig?: number }

const golv: Record<Golv, { hal: Klang[]; ta: Klang[]; ton?: number; korn?: boolean }> = {
  kullersten: { hal: [{ typ: "bandpass", hz: 2100, q: 1.6, gain: 0.5, tid: 0.035 }, { typ: "lowpass", hz: 210, q: 0.8, gain: 1.3, tid: 0.09 }], ta: [{ typ: "bandpass", hz: 1500, q: 1.1, gain: 0.22, tid: 0.07 }] },
  tra: { hal: [{ typ: "bandpass", hz: 640, q: 3.4, gain: 1, tid: 0.06 }, { typ: "lowpass", hz: 150, q: 2.5, gain: 1.7, tid: 0.16 }], ta: [{ typ: "bandpass", hz: 430, q: 2.4, gain: 0.5, tid: 0.09 }], ton: 118 },
  sno: { hal: [{ typ: "bandpass", hz: 3100, q: 0.9, gain: 0.16, tid: 0.26, stig: 0.05 }, { typ: "lowpass", hz: 320, q: 0.6, gain: 0.5, tid: 0.2, stig: 0.03 }], ta: [{ typ: "bandpass", hz: 2300, q: 1.2, gain: 0.2, tid: 0.24, stig: 0.06 }], korn: true },
};

function slag(c: AudioContext, ut: AudioNode, k: Klang, nar: number, styrka: number, korn: boolean) {
  const kalla = c.createBufferSource();
  kalla.buffer = brus(c, k.tid * 3 + 0.05);
  const filter = c.createBiquadFilter();
  filter.type = k.typ;
  filter.frequency.value = k.hz * (0.94 + Math.random() * 0.12);
  filter.Q.value = k.q;
  const g = c.createGain();
  const topp = k.gain * styrka;
  const stig = k.stig ?? 0.002;
  g.gain.setValueAtTime(0.0001, nar);
  g.gain.exponentialRampToValueAtTime(topp, nar + stig);
  if (korn) for (let i = 1; i < 11; i++) g.gain.linearRampToValueAtTime(topp * (Math.random() < 0.5 ? 0.18 : 0.9) * (1 - i / 13), nar + stig + (k.tid * i) / 10);
  g.gain.exponentialRampToValueAtTime(0.0001, nar + stig + k.tid * 2);
  kalla.connect(filter).connect(g).connect(ut);
  kalla.start(nar);
  kalla.stop(nar + stig + k.tid * 2.2);
}

/** Fyra steg i gångtakt. */
export async function spelaSteg(pa: Golv, antal = 4): Promise<number> {
  ctx ??= new AudioContext();
  await ctx.resume();
  const c = ctx;
  const g = golv[pa];
  const ut = c.createDynamicsCompressor();
  const volym = c.createGain();
  volym.gain.value = 0.8;
  ut.connect(volym).connect(c.destination);
  const takt = 0.54;
  for (let i = 0; i < antal; i++) {
    const nar = c.currentTime + 0.05 + i * takt + Math.random() * 0.018;
    const styrka = 0.75 + Math.random() * 0.25;
    const sida = c.createStereoPanner();
    sida.pan.value = i % 2 ? 0.22 : -0.22;
    sida.connect(ut);
    for (const k of g.hal) slag(c, sida, k, nar, styrka, !!g.korn);
    for (const k of g.ta) slag(c, sida, k, nar + 0.13, styrka, !!g.korn);
    if (g.ton) {
      const o = c.createOscillator();
      const v = c.createGain();
      o.frequency.setValueAtTime(g.ton, nar);
      o.frequency.exponentialRampToValueAtTime(g.ton * 0.72, nar + 0.14);
      v.gain.setValueAtTime(0.32 * styrka, nar);
      v.gain.exponentialRampToValueAtTime(0.0001, nar + 0.2);
      o.connect(v).connect(sida);
      o.start(nar);
      o.stop(nar + 0.22);
    }
  }
  return antal * takt * 1000;
}
