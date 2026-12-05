'use client';

// Contenu de la fenêtre flottante (rendu par portail, voir lib/prelude/use-pip) :
// l'orbe, qui remplit la fenêtre (clic = lecture / pause, anneau du Pomodoro),
// et une barre basse : les trois ambiances et le compteur du Pomodoro.
// Clavier : Espace lecture / pause, 1 · 2 · 3 les ambiances.
import { useEffect, useRef, useState } from 'react';
import type { ModeName } from '@/lib/audio/modes';
import { MODE_LABELS } from '@/lib/prelude/quiz';
import { useSound } from '@/lib/prelude/soundscape-context';
import { fmtLeft, type Pomodoro } from '@/lib/prelude/use-pomodoro';
import { IconMode } from './icons';
import { Stage } from './Stage';
import './mini.css';

const ORDER: ModeName[] = ['focus', 'relax', 'sleep'];
const BAR = 52;

export function MiniPlayer({ win, pomodoro: p, onChooseMode }: {
  win: Window; pomodoro: Pomodoro; onChooseMode: (m: ModeName) => void;
}) {
  const s = useSound();
  const [size, setSize] = useState({ w: win.innerWidth, h: win.innerHeight });

  useEffect(() => {
    const measure = () => setSize({ w: win.innerWidth, h: win.innerHeight });
    measure();
    win.addEventListener('resize', measure);
    return () => win.removeEventListener('resize', measure);
  }, [win]);

  // horloge propre à la fenêtre flottante : l'onglet d'origine, caché, peut être ralenti
  const { running, tick } = p;
  useEffect(() => {
    if (!running) return;
    const t = win.setInterval(tick, 500);
    return () => win.clearInterval(t);
  }, [win, running, tick]);

  // raccourcis clavier, lus sur la fenêtre flottante
  const keys = useRef({ toggle: s.toggle, onChooseMode });
  keys.current = { toggle: s.toggle, onChooseMode };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const m = ORDER[Number(e.key) - 1];
      if (m) { keys.current.onChooseMode(m); return; }
      // sur un bouton, Espace appartient au bouton
      if (e.key === ' ' && !(e.target as Element | null)?.closest?.('button')) {
        e.preventDefault();
        void keys.current.toggle();
      }
    };
    win.addEventListener('keydown', onKey);
    return () => win.removeEventListener('keydown', onKey);
  }, [win]);

  const bar = size.h >= 200 && size.w >= 180; // trop petite : l'orbe seule
  // le canevas déborde un peu (ses bords sont transparents) : l'orbe visible remplit la place
  const px = Math.max(80, Math.round(Math.min(size.w, size.h - (bar ? BAR : 0)) * 1.1));

  return (
    <div className="pr-mini">
      <div className="pr-mini-orb"><Stage px={px} pomodoro={p} floating /></div>
      {bar ? (
        <div className="pr-mini-bar">
          <div className="pr-mini-modes" role="group" aria-label="Ambiance">
            {ORDER.map((m, i) => (
              <button key={m} type="button" aria-pressed={m === s.mode} onClick={() => onChooseMode(m)}
                aria-label={MODE_LABELS[m]} title={`${MODE_LABELS[m]} (${i + 1})`}>
                <IconMode mode={m} size={18} />
              </button>
            ))}
          </div>
          <p className="pr-mini-info" aria-live="polite">
            {p.running ? (
              <><b>{fmtLeft(p.left)}</b>{p.phase === 'work' ? 'Travail' : 'Pause'}</>
            ) : MODE_LABELS[s.mode]}
          </p>
        </div>
      ) : null}
    </div>
  );
}
