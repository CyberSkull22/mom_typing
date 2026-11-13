import { useMemo, useRef } from 'react';
import type { Level, Profile } from '../core/types';
import { STAGES, charsetFor } from '../core/curriculum';
import { teachChar } from '../core/layout';
import { levelOf } from '../core/mastery';
import { makeRng } from '../core/content';
import Keyboard from '../ui/Keyboard';

interface Props {
  profile: Profile;
  onPlay: () => void;
  onAdult: () => void;
  onSwitch: () => void;
}

export function Sky({ stars }: { stars: number }) {
  const dots = useMemo(() => {
    const rng = makeRng(2024);
    return Array.from({ length: 160 }, () => ({ x: rng() * 100, y: rng() * 100, r: 1 + rng() * 2, d: rng() * 4 }));
  }, []);
  return (
    <div className="sky" aria-hidden="true">
      {dots.slice(0, Math.min(stars, dots.length)).map((s, i) => (
        <i key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.r * 2, height: s.r * 2, animationDelay: `${s.d}s` }} />
      ))}
    </div>
  );
}

export default function Home({ profile, onPlay, onAdult, onSwitch }: Props) {
  // Une même pression sur Entrée ne doit pas fermer l'écran précédent ET lancer une séance.
  const mounted = useRef(Date.now());
  const play = () => {
    if (Date.now() - mounted.current > 500) onPlay();
  };

  const all = charsetFor(STAGES.length - 1);
  const lvl = (keyId: string): Level | null => {
    const c = teachChar(keyId);
    return all.has(c) ? levelOf(profile.keys[c]) : null;
  };
  const counts = [0, 0, 0, 0];
  for (const c of all) counts[levelOf(profile.keys[c])]++;
  const today = new Date().toISOString().slice(0, 10);
  const minutesToday = Math.round(
    profile.sessions.filter((s) => s.date.slice(0, 10) === today).reduce((a, s) => a + s.durationSec, 0) / 60,
  );
  const stage = STAGES[profile.stage];

  return (
    <main className="screen home">
      <Sky stars={profile.stars} />
      <header className="topbar">
        <span className="who">{profile.name}</span>
        <nav>
          <button className="link" onClick={onSwitch}>
            Changer de joueur
          </button>
          <button className="link" onClick={onAdult}>
            Espace adulte
          </button>
        </nav>
      </header>

      <section className="home-head">
        <p className="eyebrow">
          Zone {profile.stage + 1} sur {STAGES.length}
        </p>
        <h1 className="title">{stage.name}</h1>
        <ol className="lanterns" aria-label="Progression sur l’île">
          {STAGES.map((s, i) => (
            <li key={s.name} className={i < profile.stage ? 'lit' : i === profile.stage ? 'now' : ''} title={s.name} />
          ))}
        </ol>
      </section>

      <section className="island">
        <Keyboard levelOf={lvl} fingers={false} />
        <ul className="legend">
          <li>
            <i className="dot glow-0" /> endormies <b>{counts[0]}</b>
          </li>
          <li>
            <i className="dot glow-1" /> éveillées <b>{counts[1]}</b>
          </li>
          <li>
            <i className="dot glow-2" /> brillantes <b>{counts[2]}</b>
          </li>
          <li>
            <i className="dot glow-3" /> rayonnantes <b>{counts[3]}</b>
          </li>
        </ul>
      </section>

      <section className="center-col">
        <button className="btn primary big" onClick={play} autoFocus>
          {profile.sessions.length ? 'Commencer la nuit' : 'Commencer l’aventure'}
        </button>
        <p className="fineprint">
          {minutesToday >= profile.settings.minutes
            ? `Tu as déjà joué ${minutesToday} min aujourd’hui. Les lucioles aiment aussi se reposer : un peu chaque jour vaut mieux que beaucoup d’un coup.`
            : `Une nuit dure environ ${profile.settings.minutes} minutes. Touche Entrée pour commencer.`}
        </p>
      </section>
    </main>
  );
}
