import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type N = { n: string; d: number; l: string };
type Raw = [string, number, string];
const mk = (lines: Raw[][]): N[][] => lines.map((ln) => ln.map(([n, d, l]) => ({ n, d, l })));

function createCtx(): AudioContext {
  // iOS: toca mesmo com a chave de silencioso ligada (Safari 16.4+)
  try { (navigator as any).audioSession.type = "playback"; } catch {}
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  const ctx: AudioContext = new AC();
  // desbloqueio: toca 1 amostra de silêncio dentro do gesto do usuário
  const b = ctx.createBuffer(1, 1, ctx.sampleRate);
  const s = ctx.createBufferSource();
  s.buffer = b;
  s.connect(ctx.destination);
  s.start(0);
  return ctx;
}

const pluckCache = new Map<string, AudioBuffer>();

function pluck(ctx: AudioContext, freq: number, when: number, ring = 1.2, vol = 0.9) {
  const sr = ctx.sampleRate;
  const key = `${sr}:${freq.toFixed(2)}`;
  let buf = pluckCache.get(key);
  if (!buf) {
    const len = Math.round(sr * 3);
    buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const period = Math.max(2, Math.round(sr / freq));
    let prev = 0;
    for (let i = 0; i < period; i++) {
      prev = prev * 0.5 + (Math.random() * 2 - 1) * 0.5;
      d[i] = prev;
    }
    for (let i = period; i < len; i++) {
      d[i] = 0.996 * 0.5 * (d[i - period] + d[i - period + 1]);
    }
    pluckCache.set(key, buf);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 3500;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, when);
  g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol * 0.08), when + ring);
  src.connect(lp);
  lp.connect(g);
  g.connect(ctx.destination);
  src.start(when);
  src.stop(when + ring + 0.05);
}

// d = duração em colcheias (1 = colcheia, 2 = semínima)
export const SONGS = [
    {
    slug: "atirei-o-pau-no-gato",
    title: "Atirei o pau no gato",
    time: "4/4",
    bpm: 100,
    lines: mk([
      [["G",3,"A"],["F",1,"ti"],["E",1,"rei"],["D",1,"o"],["E",1,"pau"],["F",1,"no"],["G",2,"ga"],["G",2,"to"],["G",2,"to"],["A",1,"Mas"],["G",1,"o"]],
      [["F",2,"ga"],["F",2,"to"],["F",2,"to"],["G",1,"não"],["F",1,"mor"],["E",2,"reu"],["E",2,"reu"],["E",2,"reu"],["C",1,"Do"],["C",1,"na"]],
      [["A",2,"Chi"],["A",2,"ca"],["A",2,"ca"],["B",1,"ad"],["A",1,"mi"],["G",2,"rou"],["G",2,"se"],["G",2,"se"],["G",1,"do"],["A",1,"ber"]],
      [["G",2,"ro"],["E",1,"do"],["F",1,"ber"],["G",1,"ro"],["F",1,"que"],["E",1,"o"],["D",1,"ga"],["C",2,"to"],["G",2,"deu"],["C",2,"Miau!"],["R",2,""]],
    ]),
  },
      {
    slug: "se-essa-rua-fosse-minha",
    title: "Se essa rua fosse minha",
    time: "4/4",
    bpm: 65,
    lines: mk([
      [["E",1,"Se es"],["E",1,"sa"],["A",1,"ru"],["A",1,"a"],["E",1,"se es"],["C",1,"sa"],["A3",1,"ru"],["C",1,"a"],["G",1,"fos"],["F",1,"se"],["E",2,"mi"],["B3",4,"nha"]],
      [["E",1,"eu"],["E",1,"man"],["B",1,"da"],["B",1,"va"],["G#",1,"eu"],["E",1,"man"],["F",1,"da"],["E",1,"va"],["C5",1,"la"],["B",1,"dri"],["A",6,"lhar"]],
      [["E",1,"com"],["E",1,"pe"],["A",1,"dri"],["A",1,"nhas"],["C5",1,"com"],["B",1,"pe"],["A",1,"dri"],["G",1,"nhas"],["F",1,"de"],["E",1,"bri"],["G",2,"lhan"],["F",4,"te"]],
    ]),
  },
  {
    slug: "ciranda-cirandinha",
    title: "Ciranda, cirandinha",
    key: "G",
    lines: mk([
      [["D",1,"Ci"],["G",1,"ran"],["G",1,"da"],["B",1,"ci"],["B",1,"ran"],["D5",1,"di"],["D5",1,"nha"],["C5",1,"va"],["B",1,"mos"],["A",1,"to"],["D5",1,"dos"],["B",1,"ci"],["A",1,"ran"],["G",2,"dar"],["B",1,"va"],["D5",1,"mos"]],
      [["C5",1,"dar"],["B",1,"a"],["A",1,"me"],["G",1,"ia"],["F#",1,"vol"],["D",1,"ta"],["C5",1,"vol"],["A",1,"ta e"],["B",1,"me"],["G",1,"ia"],["A",1,"va"],["F#",1,"mos"],["G",2,"dar"],["D",1,"O"],["D",1,"a"]],
      [["G",1,"nel"],["G",1,"que"],["B",1,"tu"],["B",1,"me"],["D5",1,"des"],["D5",1,"te"],["C5",1,"e"],["B",1,"ra"],["A",1,"vi"],["D5",1,"dro e"],["B",1,"se"],["A",1,"que"],["G",2,"brou"],["B",1,"O"],["D5",1,"a"]],
      [["C5",1,"mor"],["B",1,"que"],["A",1,"tu"],["G",1,"me"],["F#",1,"ti"],["D",1,"nhas"],["C5",1,"e"],["A",1,"ra"],["B",1,"pou"],["G",1,"co e"],["A",1,"se a"],["F#",1,"ca"],["G",3,"bou"]],
    ]),
  },
  // {
  //   slug: "marcha-soldado",
  //   title: "Marcha Soldado",
  //   lines: mk([
  //     [["G",1,"Mar"],["G",1,"cha"],["G",2,"sol"],["E",1,"da"],["E",1,"do"],["C",2,"ca"],["E",1,"be"],["E",1,"ça"],["G",1,"de"],["G",2,"pa"],["E",1,"pel"]],
  //     [["G",1,"Se"],["G",1,"não"],["G",2,"mar"],["E",1,"char"],["E",1,"di"],["C",2,"rei"],["E",1,"to"],["E",1,"vai"],["G",1,"pre"],["G",1,"so"],["E",1,"no"],["C",2,"quar"],["C",2,"tel"]],
  //     [["A",1,"O"],["A",1,"quar"],["G",2,"tel"],["F",1,"pe"],["F",1,"gou"],["E",2,"fo"],["E",1,"go"],["D",1,"a"],["D",1,"po"],["E",1,"lí"],["D",1,"cia"],["C",2,"deu"],["C",2,"si"],["C",2,"nal"]],
  //     [["G",1,"A"],["G",1,"co"],["G",2,"de"],["G",1,"a"],["G",1,"co"],["G",2,"de"],["G",1,"a"],["G",1,"co"],["G",2,"de"],["F",1,"a"],["E",1,"ban"],["D",1,"dei"],["E",1,"ra"],["C",2,"na"],["C",2,"cio"],["C",2,"nal"]],
  //   ]),
  // },
  // {
  //   slug: "o-cravo-e-a-rosa",
  //   title: "O Cravo e a Rosa",
  //   lines: mk([
  //     [["G",1,"O"],["G",1,"cra"],["G",2,"vo"],["F",1,"bri"],["E",1,"gou"],["F",1,"com"],["G",1,"a"],["G",2,"ro"],["G",2,"sa"]],
  //     [["A",1,"De"],["A",1,"bai"],["G",2,"xo"],["F",1,"de"],["E",1,"u"],["F",1,"ma"],["G",1,"sa"],["E",1,"ca"],["C",2,"da"]],
  //     [["G",1,"O"],["G",1,"cra"],["G",2,"vo"],["F",1,"sa"],["E",1,"iu"],["F",1,"fe"],["G",1,"ri"],["G",2,"do"]],
  //     [["A",1,"E"],["A",1,"a"],["G",2,"ro"],["F",1,"sa"],["E",1,"des"],["F",1,"pe"],["G",1,"ta"],["E",1,"la"],["C",2,"da"]],
  //     [["G",1,"O"],["G",1,"cra"],["G",2,"vo"],["F",1,"fi"],["E",1,"cou"],["F",1,"do"],["G",1,"en"],["G",2,"te"]],
  //     [["A",1,"A"],["A",1,"ro"],["G",2,"sa"],["F",1,"foi"],["E",1,"vi"],["F",1,"si"],["G",1,"tar"],["E",1,"zi"],["C",2,"nha"]],
  //   ]),
  // },
];

// ===== NÍVEL MÉDIO (acordes) =====
type CN = { n: string[]; s: number[]; d: number; v: number; l: string };
type CRaw = [string, number, string, number?];
const mc = (lines: CRaw[][]): CN[][] =>
  lines.map((ln) => ln.map(([ps, d, l, v]) => {
    const p = ps.split(" ").map((x) => x.split("/"));
    return { n: p.map((x) => x[0]!), s: p.map((x) => +x[1]!), d, v: v ?? d, l };
  }));

const LET: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const DIA: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const OPEN: Record<number, number> = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };

function pitch(p: string) {
  const m = /^([A-G])(#?)(\d)$/.exec(p)!;
  const oct = +m[3]!;
  return {
    midi: 12 * (oct + 1) + LET[m[1]!]! + (m[2] ? 1 : 0),
    step: oct * 7 + DIA[m[1]!]! - 30 + 7,
    sharp: !!m[2],
  };
}

export const SONGS_MEDIO = [
  {
    slug: "atirei-o-pau-no-gato",
    title: "Atirei o pau no gato",
    bpm: 100,
    pickup: 0,
    lines: mc([
      [["G4/1",1,"A"],["F4/1",1,"ti"],["E4/1 C4/3 C3/5",1,"rei"],["D4/1 B3/2 G2/6",1,"o"],["E4/1 G3/3 C3/5",1,"pau"],["F4/1 A3/3 F3/5",1,"no"],["G4/1 E4/2 C4/3 C3/5",2,"ga"],["G4/1 B3/2 D4/2 G2/6",2,"to"],["G4/1 E4/2 C4/3 C3/5",2,"to"],["A4/1 C4/2 F3/5",2,"Mas"],["G4/1 E4/2 C4/3 C3/5",2,"o"]],
      [["F4/1 C4/2 A3/3 F3/5",2,"ga"],["F4/1 A3/3 C4/2",2,"to"],["F4/1 C4/2",1,"to"],["G4/1 B3/2 G2/6",1,"não"],["F4/1 A3/3 C3/5",1,"mor"],["E4/1 G3/3 C4/2 C3/5",2,"reu"],["E4/1 C4/2 G3/3",2,"reu"],["E4/1 G3/3 C3/5",2,"reu"],["C4/1 G3/3 C3/5",1,"Do"],["C4/1 E3/4 G2/6",2,"na"]],
      [["A4/1 C4/2 E3/4 A2/5",2,"Chi"],["A4/1 C4/2",2,"ca"],["A4/1 E4/2 C4/3 A2/5",2,"ca"],["B4/1 D4/2 G3/3 G2/6",1,"ad"],["A4/1 C4/2 E3/4",1,"mi"],["G4/1 B3/2 D4/2 G2/6",2,"rou"],["G4/1 D4/2 B3/2",2,"se"],["G4/1 E4/2 C4/3 C3/5",2,"se"],["G4/1 B3/2 D4/2 G2/6",1,"do"],["A4/1 C4/2 E3/4 A2/5",1,"ber"]],
      [["G4/1 B3/2 D4/2 F4/1 G2/6",2,"ro"],["E4/1 G3/3 C3/5",1,"do"],["F4/1 A3/3 C3/5 F2/6",1,"ber"],["G4/1 D4/2 B3/2 G2/6",1,"ro"],["F4/1 C4/2 A3/3",1,"que"],["E4/1 G3/3 C4/2 C3/5",1,"o"],["D4/1 F4/1 A3/3 D3/4",2,"ga"],["C4/1 E4/1 G3/3 C3/5",2,"to"],["G4/1 B3/2 D4/2 F4/1 G2/6",2,"deu"],["C5/1 E4/2 G4/1 C3/5",2,"Miau!"],["R",2,""]],
    ]),
  },
  {
    slug: "se-essa-rua-fosse-minha",
    title: "Se essa rua fosse minha",
    bpm: 65,
    pickup: 2,
    lines: mc([
      [["E4/2",1,"Se es"],["E4/2",1,"sa"],["A4/1 E4/2 C4/3 A2/5",1,"ru"],["A4/1",1,"a"],["E4/2",1,"se es"],["C4/3",1,"sa"],["A3/3 A2/5",1,"ru"],["C4/2",1,"a"],["G4/1",1,"fos"],["F4/1",1,"se"]],
      [["E4/1 G#3/3 E2/6",2,"mi"],["B3/2",1,"nha",4],["B2/5",1,""],["E2/6",2,"",4],["E4/1",1,"eu"],["E4/1",1,"man"],["B4/1 G#4/2 E4/3 E2/6",1,"da"],["B4/1",1,"va"],["G#4/2",1,"eu"],["E4/1",1,"man"],["F4/2 D4/3 G#3/4",1,"da"],["E4/1",1,"va"],["C5/1 F4/2 D4/3",1,"la"],["B4/1",1,"dri"]],
      [["A4/1 A2/5",1,"lhar",6],["E4/2",1,""],["C4/3",1,""],["C3/5",1,""],["A2/5",2,""],["E4/1",1,"com"],["E4/1",1,"pe"],["A4/1 E4/2 C4/3 A2/5",1,"dri"],["A4/1",1,"nhas"],["C5/1 E4/3",1,"com"],["B4/1 D4/3",1,"pe"],["A4/1 C#4/3",1,"dri"],["G4/2",1,"nhas"],["F4/2 A3/4",1,"de"],["E4/1",1,"bri"]],
      [["G4/1 A2/5",1,"lhan",2],["A3/3",1,""],["F4/1",1,"te",4],["A3/3",1,""],["A2/5",1,""],["A3/3",1,""],["F4/1",1,""],["F4/1",1,""],["E4/1 D4/2 A3/3 B2/5",2,""],["B4/1 B3/2 E2/6",1,""],["G#4/1",1,""],["E4/1 G#3/4",1,""],["D4/2",1,""],["C4/2",1,""],["B3/2",1,""]],
      [["A2/5 E3/4 A3/3",8,"",8],["A4/1 E4/2 C4/3",8,"",8]],
    ]),
  },
];
export type ChordSong = (typeof SONGS_MEDIO)[number];

const cTop = 30, cGap = 10, cBottom = cTop + cGap * 4;
const cLyric = cBottom + 45, cTab = cLyric + 25, cTg = 12;
const cH = cTab + cTg * 5 + 15;
const CX = 130, CW = 70;

export function ChordStaff({ notes, pickup = 0, active, offset = 0, fit = false }: { notes: CN[]; pickup?: number; active: number | null; offset?: number; fit?: boolean }) {
  const W = CX + notes.length * CW + 40;
  const yFor = (step: number) => cBottom - step * (cGap / 2);
  let acc = offset;
  return (
    <svg viewBox={`0 0 ${W} ${cH}`} {...(fit ? { className: "w-full text-foreground" } : { height: cH * 1.4, width: W * 1.4, className: "max-w-none text-foreground" })}>
      {[0,1,2,3,4].map((i) => <line key={i} x1={20} x2={W-10} y1={cTop+i*cGap} y2={cTop+i*cGap} stroke="currentColor" />)}
      <text x={24} y={cBottom+6} fontSize={62} fill="currentColor">𝄞</text>
      <text x={72} y={cTop+19} fontSize={20} fontWeight={700} fill="currentColor">4</text>
      <text x={72} y={cTop+39} fontSize={20} fontWeight={700} fill="currentColor">4</text>
      {[0,1,2,3,4,5].map((i) => <line key={i} x1={20} x2={W-10} y1={cTab+i*cTg} y2={cTab+i*cTg} stroke="currentColor" strokeOpacity={0.5} />)}
      {["T","A","B"].map((c,i) => <text key={c} x={28} y={cTab+20+i*18} fontSize={16} fontWeight={700} fill="currentColor">{c}</text>)}
      {notes.map((ev, i) => {
        if (ev.n.includes("R")) {
          acc += ev.d;
          const x = CX + i * CW;
          const on = active === i;
          return <g key={i}>{on && <rect x={x-28} y={8} width={56} height={cH-12} rx={8} fill="var(--highlight)" opacity={0.8}/>}<text x={x} y={cTop+22} textAnchor="middle" fontSize={30} fill="currentColor">𝄽</text><text x={x} y={cLyric} textAnchor="middle" fontSize={14} fill="currentColor">{ev.l}</text></g>;
        }
        const start = acc;
        acc += ev.d;
        const x = CX + i * CW;
        const on = active === i;
        const color = on ? "var(--note-active)" : "currentColor";
        const bar = i > 0 && start >= pickup && (start - pickup) % 8 === 0;
        const hs = ev.n.map((p) => pitch(p)).sort((a,b) => a.step-b.step);
        let prevStep = -99, prevShift = false;
        const heads = hs.map((h) => {
          const shift = h.step - prevStep === 1 && !prevShift;
          prevStep = h.step;
          prevShift = shift;
          return { ...h, dx: shift ? 11 : 0 };
        });
        const lo = heads[0], hi = heads[heads.length-1];
        const ledgers: number[] = [];
        if (lo && hi) {
          for (let st=-2; st>=lo.step; st-=2) ledgers.push(st);
          for (let st=10; st<=hi.step; st+=2) ledgers.push(st);
        }
        const stem = ev.v >= 2;
        const down = hi ? hi.step >= 4 : false;
        const dotted = ev.v === 3;
        return (
          <g key={i}>
            {on && <rect x={x-28} y={8} width={56} height={cH-12} rx={8} fill="var(--highlight)" opacity={0.8} />}
            {bar && <line x1={x-CW/2} x2={x-CW/2} y1={cTop} y2={cTab+cTg*5} stroke="currentColor" />}
            {ledgers.map((st) => <line key={st} x1={x-12} x2={x+12} y1={yFor(st)} y2={yFor(st)} stroke="currentColor" />)}
            {heads.map((h,k) => {
              const y=yFor(h.step), cx=x+h.dx;
              return <g key={k}>{h.sharp && <text x={cx-20} y={y+7} fontSize={18} fill={color}>♯</text>}<ellipse cx={cx} cy={y} rx={7} ry={5} fill={ev.v>=2?"none":color} stroke={color} strokeWidth={1.5} transform={`rotate(-20 ${cx} ${y})`}/></g>;
            })}
            {stem && hi && <line x1={down?x-6:x+6} x2={down?x-6:x+6} y1={yFor(hi.step)} y2={down?yFor(hi.step)+32:yFor(hi.step)-32} stroke={color} strokeWidth={1.5}/>} 
            {ev.v===1 && hi && <path d={down?`M${x-6} ${yFor(hi.step)+32} q 12 -8 8 -22`:`M${x+6} ${yFor(hi.step)-32} q 12 8 8 22`} stroke={color} strokeWidth={2} fill="none"/>}
            {dotted && hi && <circle cx={x+13} cy={yFor(hi.step)} r={2} fill={color}/>} 
            <text x={x} y={cLyric} textAnchor="middle" fontSize={14} fontWeight={on?700:400} fill={color}>{ev.l}</text>
            {ev.n.map((p,k) => {
              const s=ev.s[k]!;
              const y=cTab+(s-1)*cTg;
              return <g key={k}><rect x={x-8} y={y-8} width={16} height={16} fill="var(--card)"/><text x={x} y={y+5} textAnchor="middle" fontSize={14} fontWeight={700} fill={color}>{pitch(p).midi-OPEN[s]!}</text></g>;
            })}
          </g>
        );
      })}
      <line x1={W-10} x2={W-10} y1={cTop} y2={cTab+cTg*5} stroke="currentColor" strokeWidth={3}/>
    </svg>
  );
}

export function SongPlayer({ song, full = false }: { song: (typeof SONGS)[number]; full?: boolean }) {
  const { title, lines } = song;
  const notes = lines.flat();
  const [active, setActive] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const stopRef = useRef<() => void>(() => {});
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => stopRef.current(), []);
  useEffect(() => {
    const el = scrollRef.current;
    if (!full && el && active !== null) {
      const x = (SX + active * NOTE_W) * 1.4;
      el.scrollTo({ left: x - el.clientWidth / 3, behavior: "smooth" });
    }
  }, [active]);

  const play = async () => {
    if (playing) return stopRef.current();
    const ctx = createCtx();
    if (ctx.state !== "running") await ctx.resume().catch(() => {});
    const eighth = 60 / (song.bpm ?? 90) / 2;
    let t = ctx.currentTime + 0.2;
    const timers: number[] = [];
    notes.forEach((note, i) => {
      const dur = note.d * eighth;
      if (note.n !== "R") {
        const freq = 440 * Math.pow(2, (MIDI[note.n]! - 69) / 12);
        pluck(ctx, freq, t); // a corda continua soando um pouco depois
      }
      timers.push(window.setTimeout(() => setActive(i), (t - ctx.currentTime) * 1000));
      t += dur;
    });
    const stop = () => { timers.forEach(clearTimeout); ctx.close(); setActive(null); setPlaying(false); };
    timers.push(window.setTimeout(stop, (t - ctx.currentTime) * 1000 + 200));
    stopRef.current = stop;
    setPlaying(true);
  };

  const cur = active !== null ? notes[active] : undefined;
  return (
    <section className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="font-display text-5xl font-extrabold leading-tight">{title}</h1>
      <p className="mt-3 text-muted-foreground">Aperte play e acompanhe as notas acendendo na partitura e na tablatura.</p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button onClick={play} className="rounded-full bg-primary px-8 py-3 font-semibold text-primary-foreground shadow-lg transition hover:scale-105">
          {playing ? "■ Parar" : "▶ Tocar"}
        </button>
        {cur && <span className="rounded-full bg-highlight px-4 py-2 font-display text-lg font-semibold">{SOLFEJO[cur.n]} · “{cur.l}”</span>}
      </div>
      {full ? (
        <div className="mt-8 space-y-4 rounded-2xl bg-card p-4 shadow-sm">
          {lines.map((ln, li) => {
            const off = lines.slice(0, li).reduce((a, l) => a + l.length, 0);
            return <Staff timeSig={song.time ?? "2/4"} keyG={song.key === "G"} key={li} notes={ln} active={active === null ? null : active - off} fit />;
          })}
        </div>
      ) : (
        <>
          <div ref={scrollRef} className="mt-8 overflow-x-auto rounded-2xl bg-card p-4 shadow-sm">
            <Staff timeSig={song.time ?? "2/4"} keyG={song.key === "G"} notes={notes} active={active} />
          </div>
          <Link href={`/musica/${song.slug}`} className="mt-4 inline-block font-semibold text-primary underline-offset-4 hover:underline">
            Ver partitura completa →
          </Link>
        </>
      )}
    </section>
  );
}

const staffTop = 30, gap = 10, staffBottom = staffTop + gap * 4;
const lyricY = staffBottom + 45, tabTop = lyricY + 25, tg = 12;
const H = tabTop + tg * 5 + 15;

function Staff({ timeSig, keyG, notes, active, fit = false }: { timeSig: string; keyG: boolean; notes: N[]; active: number | null; fit?: boolean }) {
  const W = SX + notes.length * NOTE_W + 40;
  const yFor = (n: string) => staffBottom - STEP[n]! * (gap / 2);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} {...(fit ? { className: "w-full text-foreground" } : { height: H * 1.4, width: W * 1.4, className: "max-w-none text-foreground" })}>
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={20} x2={W - 10} y1={staffTop + i * gap} y2={staffTop + i * gap} stroke="currentColor" />)}
      <text x={24} y={staffBottom + 6} fontSize={62} fill="currentColor">𝄞</text>
      {keyG && <text x={58} y={staffTop + 9} fontSize={26} fill="currentColor">♯</text>}
      <text x={72} y={staffTop + 19} fontSize={20} fontWeight={700} fill="currentColor">{timeSig.split("/")[0]}</text>
      <text x={72} y={staffTop + 39} fontSize={20} fontWeight={700} fill="currentColor">{timeSig.split("/")[1]}</text>
      {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={20} x2={W - 10} y1={tabTop + i * tg} y2={tabTop + i * tg} stroke="currentColor" strokeOpacity={0.5} />)}
      {["T", "A", "B"].map((c, i) => <text key={c} x={28} y={tabTop + 20 + i * 18} fontSize={16} fontWeight={700} fill="currentColor">{c}</text>)}
      <line x1={W - 10} x2={W - 10} y1={staffTop} y2={tabTop + tg * 5} stroke="currentColor" strokeWidth={3} />
      {notes.map((note, i) => {
        const x = SX + i * NOTE_W;
        if (note.n === "R") return <text key={i} x={x} y={staffTop + 22} textAnchor="middle" fontSize={30} fill="currentColor">𝄽</text>;
        const on = active === i;
        const y = yFor(note.n);
        const down = STEP[note.n]! >= 4;
        const color = on ? "var(--note-active)" : "currentColor";
        const [s, f] = TAB[note.n]!;
        return (
          <g key={i}>
            {on && <rect x={x - 28} y={8} width={56} height={H - 12} rx={8} fill="var(--highlight)" opacity={0.8} />}
            {note.n === "C" && <line x1={x - 13} x2={x + 13} y1={y} y2={y} stroke="currentColor" />}
            {note.n === "D#5" && <text x={x - 20} y={y + 6} fontSize={20} fill={color}>♯</text>}
            <ellipse cx={x} cy={y} rx={7} ry={5} fill={note.d >= 3 ? "none" : color} stroke={color} strokeWidth={1.5} transform={`rotate(-20 ${x} ${y})`} />
            {note.d === 3 && <circle cx={x + 13} cy={y} r={2} fill={color} />}
            <text x={x} y={lyricY} textAnchor="middle" fontSize={14} fontWeight={on ? 700 : 400} fill={color}>{note.l}</text>
            <rect x={x - 8} y={tabTop + s * tg - 8} width={16} height={16} fill="var(--card)" />
            <text x={x} y={tabTop + s * tg + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={color}>{f}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function ChordPlayer({ song, full=false }: { song: ChordSong; full?: boolean }) {
  const { title, lines, pickup }=song;
  const notes=lines.flat();
  const [active,setActive]=useState<number|null>(null);
  const [playing,setPlaying]=useState(false);
  const stopRef=useRef<()=>void>(()=>{});
  const scrollRef=useRef<HTMLDivElement>(null);
  useEffect(()=>()=>stopRef.current(),[]);
  useEffect(()=>{ const el=scrollRef.current; if(!full&&el&&active!==null){ const x=(CX+active*CW)*1.4; el.scrollTo({left:x-el.clientWidth/3,behavior:"smooth"}); }},[active,full]);
  const play=async()=>{
    if(playing)return stopRef.current();
    const ctx=createCtx();
    if(ctx.state!=="running")await ctx.resume().catch(()=>{});
    const bpm=song.bpm;
    const eighth=60/bpm/2;
    let t=ctx.currentTime+0.2;
    const timers:number[]=[];
    notes.forEach((ev,i)=>{
      if (ev.n.includes("R")) {
        timers.push(window.setTimeout(()=>setActive(i),(t-ctx.currentTime)*1000));
        t += ev.d * eighth;
        return;
      }
      const ring=Math.max(ev.v*eighth*1.1,0.5);
      const withIndex=ev.n.map((p,k)=>({p,s:ev.s[k]!}));
      const basses=withIndex.filter(({s})=>s>=5).sort((a,b)=>pitch(a.p).midi-pitch(b.p).midi);
      const harmony=withIndex.filter(({s})=>s<5).sort((a,b)=>pitch(a.p).midi-pitch(b.p).midi);

      // Baixo acompanha o pulso antes da melodia/acorde.
      basses.forEach(({p},k)=>{
        const freq=440*Math.pow(2,(pitch(p).midi-69)/12);
        pluck(ctx,freq,t+k*0.018,ring*1.15,0.48);
      });

      // Arpejo curto para duos, triades e tetrades.
      harmony.forEach(({p},k)=>{
        const freq=440*Math.pow(2,(pitch(p).midi-69)/12);
        pluck(ctx,freq,t+0.035+k*0.018,ring,0.9/Math.sqrt(harmony.length));
      });
      timers.push(window.setTimeout(()=>setActive(i),(t-ctx.currentTime)*1000));
      t+=ev.d*eighth;
    });
    const stop=()=>{timers.forEach(clearTimeout);ctx.close();setActive(null);setPlaying(false);};
    timers.push(window.setTimeout(stop,(t-ctx.currentTime)*1000+600));
    stopRef.current=stop;setPlaying(true);
  };
  const cur=active!==null?notes[active]:undefined;
  return (
    <section className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="font-display text-5xl font-extrabold leading-tight">{title}</h1>
      <p className="mt-3 text-muted-foreground">Nível médio: melodia com acordes. Aperte play e acompanhe na partitura e na tablatura.</p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button onClick={play} className="rounded-full bg-primary px-8 py-3 font-semibold text-primary-foreground shadow-lg transition hover:scale-105">{playing?"■ Parar":"▶ Tocar"}</button>
        {cur?.l&&<span className="rounded-full bg-highlight px-4 py-2 font-display text-lg font-semibold">“{cur.l}”</span>}
      </div>
      {full?(
        <div className="mt-8 space-y-4 rounded-2xl bg-card p-4 shadow-sm">
          {lines.map((ln,li)=>{const off=lines.slice(0,li).reduce((a,l)=>a+l.length,0);const t0=lines.slice(0,li).flat().reduce((a,e)=>a+e.d,0);return <ChordStaff key={li} notes={ln} pickup={pickup} active={active===null?null:active-off} offset={t0} fit/>;})}
        </div>
      ):(
        <><div ref={scrollRef} className="mt-8 overflow-x-auto rounded-2xl bg-card p-4 shadow-sm"><ChordStaff notes={notes} pickup={pickup} active={active}/></div><Link href={`/musica/${song.slug}/medio`} className="mt-4 inline-block font-semibold text-primary underline-offset-4 hover:underline">Ver partitura completa →</Link></>
      )}
    </section>
  );
}

const MIDI: Record<string, number> = { A3: 57, B3: 59, C: 60, D: 62, E: 64, F: 65, "F#": 66, G: 67, "G#": 68, A: 69, B: 71, C5: 72, D5: 74, "D#5": 75, E5: 76, "F#5": 78, G5: 79 };
const STEP: Record<string, number> = { A3: -4, B3: -3, C: -2, D: -1, E: 0, F: 1, "F#": 1, G: 2, "G#": 2, A: 3, B: 4, C5: 5, D5: 6, "D#5": 6, E5: 7, "F#5": 8, G5: 9 };
const TAB: Record<string, [number, number]> = { A3: [2, 2], B3: [1, 0], C: [1, 1], D: [1, 3], E: [0, 0], F: [0, 1], "F#": [0, 2], G: [0, 3], "G#": [0, 4], A: [0, 5], B: [0, 7], C5: [0, 8], D5: [0, 10], "D#5": [0, 11], E5: [0, 12], "F#5": [0, 14], G5: [0, 15] };
const SOLFEJO: Record<string, string> = { A3: "Lá", B3: "Si", C: "Dó", D: "Ré", E: "Mi", F: "Fá", "F#": "Fá#", G: "Sol", "G#": "Sol#", A: "Lá", B: "Si", C5: "Dó", D5: "Ré", "D#5": "Ré#", E5: "Mi", "F#5": "Fá#", G5: "Sol", R: "Pausa" };
const SX = 130, NOTE_W = 70;
