import { useEffect, useRef, useState } from "react";

// ordem visual como na imagem: agudo (esquerda) -> grave (direita)
const STRINGS = [
  { l: "e", name: "Mi agudo", f: 329.63 },
  { l: "B", name: "Si", f: 246.94 },
  { l: "G", name: "Sol", f: 196.0 },
  { l: "D", name: "Ré", f: 146.83 },
  { l: "A", name: "Lá", f: 110.0 },
  { l: "E", name: "Mi grave", f: 82.41 },
];

function pluck(ctx: AudioContext, f: number, t: number, len: number) {
  const g = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(f * 8, t);
  lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.25, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0005, t + len);
  lp.connect(g).connect(ctx.destination);
  [["sawtooth", 1], ["triangle", 2]].forEach(([type, m]) => {
    const o = ctx.createOscillator();
    o.type = type as OscillatorType;
    o.frequency.value = f * (m as number);
    o.connect(lp);
    o.start(t); o.stop(t + len);
  });
}

// arrasto: 0,6 segundo em cada corda; cada corda recebe 2 toques de 4 segundos
const STRUM_STEP = 0.6;
const STRUM_RING = 3;
const TAP_LEN = 4;
const TAPS_PER_STRING = 2;
const GAP = 0.5;

export type TuningEvent = { at: number; string: number; dur: number; kind: "strum" | "tap" };

const firstStrumEnd = () => STRINGS.length * STRUM_STEP;

const tapStart = () => firstStrumEnd() + GAP;

const finalStrumStart = () => tapStart() + STRINGS.length * TAPS_PER_STRING * TAP_LEN + GAP;

export function tuningSchedule(): TuningEvent[] {
  const events: TuningEvent[] = [];
  // 1) arrasto inicial: agudo -> grave
  STRINGS.forEach((_, i) => {
    events.push({ at: i * STRUM_STEP, string: i, dur: STRUM_RING, kind: "strum" });
  });
  // 2) cada corda 2 vezes de 5s: grave -> agudo
  const start = tapStart();
  const block = TAPS_PER_STRING * TAP_LEN;
  [...STRINGS.keys()].reverse().forEach((i, k) => {
    for (let n = 0; n < TAPS_PER_STRING; n++) {
      events.push({ at: start + k * block + n * TAP_LEN, string: i, dur: TAP_LEN - 0.2, kind: "tap" });
    }
  });
  // 3) arrasto final: grave -> agudo
  const fin = finalStrumStart();
  [...STRINGS.keys()].reverse().forEach((i, k) => {
    events.push({ at: fin + k * STRUM_STEP, string: i, dur: STRUM_RING, kind: "strum" });
  });
  return events;
}

export function tuningDuration(): number {
  return finalStrumStart() + (STRINGS.length - 1) * STRUM_STEP + STRUM_RING;
}

export function Tuner() {
  const [active, setActive] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const stopRef = useRef<() => void>(() => {});
  useEffect(() => () => stopRef.current(), []);

  const play = () => {
    if (playing) return stopRef.current();
    const ctx = new AudioContext();
    const t0 = ctx.currentTime + 0.1;
    const timers: number[] = [];
    const at = (s: number, fn: () => void) => timers.push(window.setTimeout(fn, s * 1000 + 100));

    tuningSchedule().forEach((e) => {
      pluck(ctx, STRINGS[e.string]!.f, t0 + e.at, e.dur);
      if (e.kind === "tap") {
        at(e.at, () => setActive([e.string]));
      } else {
        at(e.at, () => setActive((a) => [...a, e.string]));
      }
    });
    at(firstStrumEnd(), () => setActive([]));

    const end = tuningDuration();
    const stop = () => { timers.forEach(clearTimeout); ctx.close(); setActive([]); setPlaying(false); };
    at(end, stop);
    stopRef.current = stop;
    setPlaying(true);
  };

  const one = active.length === 1 ? STRINGS[active[0]!] : undefined;
  return (
    <section className="mx-auto max-w-5xl px-6 py-10">
      <h2 className="font-display text-4xl font-extrabold">Afinação das cordas</h2>
      <p className="mt-3 text-muted-foreground">Primeiro um arrasto com 0,6 segundo em cada corda, do agudo ao grave. Depois cada corda é tocada 2 vezes, 4 segundos cada, do Mi grave até o Mi agudo. Para fechar, um novo arrasto de 0,6 segundo em cada corda, do grave ao agudo.</p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button onClick={play} className="rounded-full bg-primary px-8 py-3 font-semibold text-primary-foreground shadow-lg transition hover:scale-105">
          {playing ? "■ Parar" : "▶ Ouvir afinação"}
        </button>
        {one && <span className="rounded-full bg-highlight px-4 py-2 font-display text-lg font-semibold">{one.l} · {one.name}</span>}
      </div>
      <div className="mt-8 rounded-2xl bg-card p-6 shadow-sm">
        <div className="relative mx-auto flex h-64 max-w-xl justify-between px-6">
          {STRINGS.map((s, i) => {
            const on = active.includes(i);
            return (
              <div key={s.l} className="flex flex-col items-center">
                <div
                  className={`flex-1 rounded-full transition-all ${on ? "animate-pulse bg-primary" : "bg-muted-foreground/60"}`}
                  style={{ width: 1.5 + i * 0.6 + (on ? 2 : 0) }}
                />
                <span className={`mt-3 flex h-11 w-11 items-center justify-center rounded-lg font-display text-xl font-bold shadow transition ${on ? "scale-110 bg-primary text-primary-foreground" : "bg-background text-foreground"}`}>
                  {s.l}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
export function ReadingGuide() {

}
