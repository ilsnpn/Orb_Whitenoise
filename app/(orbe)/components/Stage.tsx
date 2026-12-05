'use client';

// L'orbe centrale (clic = lecture / pause, sans bouton : en pause elle est à 50 % d'opacité, en lecture pleinement blanche ; anneau du Pomodoro autour) et la ligne
// Pomodoro du panneau (interrupteur + compteur). Partagées par l'écoute et la version maniaque.
// Si le navigateur le permet, un bouton « Orbe flottante » envoie l'orbe dans une petite fenêtre
// toujours au premier plan ; sa place reste alors marquée ici, avec de quoi la ramener.
import { useSound } from '@/lib/prelude/soundscape-context';
import { usePip } from '@/lib/prelude/use-pip';
import { fmtLeft, RHYTHMS, type Pomodoro, type Rhythm } from '@/lib/prelude/use-pomodoro';
import { GlyphPause, GlyphPlay, IconPip, IconTimer } from './icons';
import { SoundOrb } from './SoundOrb';
import './listen.css';

/** `floating` : l'orbe rendue dans la fenêtre flottante elle-même (ni bouton, ni place vide). */
export function Stage({ px, pomodoro: p, floating = false }: { px: number; pomodoro: Pomodoro; floating?: boolean }) {
  const s = useSound();
  const pip = usePip();
  if (!floating && pip?.win) return <AwayStage px={px} onReturn={pip.close} />;
  // l'anneau suit le bord visible de l'orbe (ses points couvrent environ 80 % du canevas)
  const R = px * 0.42, C = 2 * Math.PI * R;
  return (
    // les points n'occupent qu'environ 80 % du canevas : ses marges transparentes sont rognées de la mise en page
    <div className="pr-l-stage" style={{ margin: `${Math.round(-px * 0.1)}px 0` }}>
      <button type="button" className="pr-l-orb" onClick={s.toggle} data-playing={s.playing}
        aria-label={s.playing ? 'Mettre en pause' : 'Écouter'} aria-pressed={s.playing}>
        <SoundOrb px={px} />
        {/* au survol, l'état sort de l'ombre au centre : lecture si en pause, pause si ça joue */}
        <span className="pr-l-orb-glyph" aria-hidden="true">
          {s.playing ? <GlyphPause size={Math.round(Math.max(36, Math.min(px * 0.09, 72)))} />
            : <GlyphPlay size={Math.round(Math.max(36, Math.min(px * 0.09, 72)))} />}
        </span>
        {p.running ? (
          <svg className="pr-l-ring" width={px} height={px} aria-hidden="true">
            <circle cx={px / 2} cy={px / 2} r={R} fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
            <circle cx={px / 2} cy={px / 2} r={R} fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - p.progress)}
              transform={`rotate(-90 ${px / 2} ${px / 2})`} />
          </svg>
        ) : null}
      </button>
      {!floating && pip?.supported ? (
        <button type="button" className="pr-pip-btn" onClick={() => void pip.open()}
          title="Garder l’orbe dans une petite fenêtre, au-dessus de vos autres fenêtres">
          <IconPip size={18} /> Orbe flottante
        </button>
      ) : null}
    </div>
  );
}

/** La place de l'orbe pendant qu'elle flotte : son contour en pointillés, et de quoi la ramener. */
function AwayStage({ px, onReturn }: { px: number; onReturn: () => void }) {
  const d = Math.round(px * 0.8); // même encombrement que l'orbe rognée
  return (
    <div className="pr-l-stage">
      <div className="pr-pip-away" style={{ width: d, height: d }}>
        <IconPip size={30} />
        <p>L’orbe flotte dans sa petite fenêtre, au‑dessus des autres.</p>
        <button type="button" className="pr-link" onClick={onReturn}>La ramener ici</button>
      </div>
    </div>
  );
}

/** Session Pomodoro : un interrupteur dans le panneau, et le compteur juste dessous quand elle tourne. */
export function PomoRow({ pomodoro: p }: { pomodoro: Pomodoro }) {
  const s = useSound();
  const toggle = (on: boolean) => {
    if (on) { p.start(); if (!s.playing) void s.toggle(); } else p.stop();
  };
  return (
    <div className="pr-pomo">
      <label className="pr-l-switch">
        <IconTimer size={20} />
        <span>Session Pomodoro</span>
        <input type="checkbox" role="switch" checked={p.running} onChange={(e) => toggle(e.target.checked)} />
        <span className="pr-l-switch-track" aria-hidden="true" />
      </label>
      <div className="pr-pomo-rhythm" role="radiogroup" aria-label="Rythme">
        {(Object.keys(RHYTHMS) as Rhythm[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={p.rhythm === k}
            onClick={() => p.setRhythm(k)}>
            {RHYTHMS[k].work}<span aria-hidden="true"> · </span><span className="pr-sr">min de travail, </span>{RHYTHMS[k].rest}<span className="pr-sr"> min de pause</span>
          </button>
        ))}
      </div>
      {p.running ? (
        <div className="pr-pomo-count" aria-live="polite">
          <span className="pr-pomo-time">{fmtLeft(p.left)}</span>
          <span className="pr-pomo-phase">{p.phase === 'work' ? `Travail · cycle ${p.cycle}` : 'Pause'}</span>
          <span className="pr-pomo-bar" aria-hidden="true"><i style={{ width: `${Math.round(p.progress * 100)}%` }} /></span>
        </div>
      ) : null}
    </div>
  );
}
