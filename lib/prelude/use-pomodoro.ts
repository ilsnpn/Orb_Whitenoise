'use client';

// Minuteur Pomodoro de la v2 : travail puis pause, en boucle. Deux rythmes au choix
// (25/5 classique, 50/10 pour les longues plages). Le rythme choisi est retenu dans
// le navigateur ; la session, elle, vit le temps de l'onglet.
import { useCallback, useEffect, useRef, useState } from 'react';

export const RHYTHMS = {
  short: { work: 25, rest: 5 },
  long: { work: 50, rest: 10 },
} as const;
export type Rhythm = keyof typeof RHYTHMS;
export type PomoPhase = 'work' | 'break';

const KEY = 'orbe.pomodoro.rhythm';
const loadRhythm = (): Rhythm => {
  try { return localStorage.getItem(KEY) === 'long' ? 'long' : 'short'; } catch { return 'short'; }
};

const endAt = (n: number, min: number) => n + min * 60_000;

type Run = { phase: PomoPhase; endsAt: number; cycle: number };

/** `onPhase` est appelé à chaque bascule automatique (fin du travail → 'break', fin de la pause → 'work'). */
export function usePomodoro(onPhase?: (next: PomoPhase) => void) {
  const [rhythm, setRhythmState] = useState<Rhythm>('short');
  const [run, setRun] = useState<Run | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const cb = useRef(onPhase);
  cb.current = onPhase;

  useEffect(() => { setRhythmState(loadRhythm()); }, []);

  const r = RHYTHMS[rhythm];
  const minutes = (ph: PomoPhase) => (ph === 'break' ? r.rest : r.work);

  // dernier état connu, lu par `tick` (fonction stable, appelable depuis une autre fenêtre)
  const live = useRef({ run, rhythm });
  live.current = { run, rhythm };

  /** Avance l'horloge et bascule de phase si l'échéance est passée. Plusieurs horloges
   *  peuvent l'appeler (cet onglet, la fenêtre flottante) : la bascule n'a lieu qu'une fois. */
  const tick = useCallback(() => {
    const n = Date.now();
    setNow(n);
    const cur = live.current.run;
    if (!cur || n < cur.endsAt) return;
    const next: PomoPhase = cur.phase === 'work' ? 'break' : 'work';
    const rr = RHYTHMS[live.current.rhythm];
    const nr: Run = { phase: next, endsAt: endAt(n, next === 'break' ? rr.rest : rr.work), cycle: next === 'work' ? cur.cycle + 1 : cur.cycle };
    live.current.run = nr;
    setRun(nr);
    cb.current?.(next);
  }, []);

  const running = !!run;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [running, tick]);

  const total = minutes(run?.phase ?? 'work') * 60_000;
  const left = run ? Math.max(0, run.endsAt - now) : 0;
  const start = () => { const n = Date.now(); setNow(n); setRun({ phase: 'work', endsAt: endAt(n, r.work), cycle: 1 }); };
  return {
    running: !!run,
    phase: run?.phase ?? 'work',
    cycle: run?.cycle ?? 1,
    left,
    progress: run ? 1 - left / total : 0,
    rhythm,
    /** Change de rythme ; si une session tourne, elle repart du début avec le nouveau rythme. */
    setRhythm: (next: Rhythm) => {
      setRhythmState(next);
      try { localStorage.setItem(KEY, next); } catch { /* stockage indisponible : tant pis */ }
      if (run) { const n = Date.now(); setNow(n); setRun({ phase: 'work', endsAt: endAt(n, RHYTHMS[next].work), cycle: 1 }); }
    },
    start,
    stop: () => setRun(null),
    tick,
  };
}
export type Pomodoro = ReturnType<typeof usePomodoro>;

export const fmtLeft = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
