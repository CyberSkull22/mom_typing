import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyStat, Level, Profile, RoundKind, RoundSpec, SessionLog } from '../core/types';
import { STAGES, charsetFor, keyName } from '../core/curriculum';
import { SHIFT } from '../core/layout';
import { advance, cpmFrom, levelOf, record, regularityFrom } from '../core/mastery';
import { makeRng } from '../core/content';
import { ROUND_INFO, nextRound } from '../core/session';
import { newMelody, playFanfare, unlockAudio } from '../core/audio';
import Round from './Round';
import Firefly from '../ui/Firefly';

type Phase = 'ready' | 'intro' | 'round' | 'stageup' | 'end';

interface Props {
  profile: Profile;
  onSave: (p: Profile) => void;
  onExit: () => void;
}

const LEVEL_WORD = ['', 'éveillée', 'brillante', 'rayonnante'];

export default function Play({ profile, onSave, onExit }: Props) {
  const [phase, setPhase] = useState<Phase>('ready');
  const [spec, setSpec] = useState<RoundSpec | null>(null);
  const [paused, setPaused] = useState(false);
  const [roundN, setRoundN] = useState(0);
  const [summary, setSummary] = useState<{ log: SessionLog; ups: { k: string; lvl: Level }[]; best: boolean } | null>(null);

  // État de travail de la séance (hors rendu : mis à jour à chaque frappe).
  const rng = useMemo(() => makeRng(Date.now()), []);
  const keys = useRef<Record<string, KeyStat>>(profile.keys);
  const stage = useRef(profile.stage);
  const stars = useRef(profile.stars);
  const history = useRef<RoundKind[]>([]);
  const startLevels = useRef<Record<string, Level>>({});
  const sess = useRef({ start: 0, targets: 0, firstTry: 0, lats: [] as number[] });
  const [, bump] = useState(0);

  const persist = useCallback(
    (extra: Partial<Profile> = {}) => {
      onSave({ ...profile, keys: keys.current, stage: stage.current, stars: stars.current, ...extra });
    },
    [onSave, profile],
  );

  const begin = useCallback(() => {
    unlockAudio();
    newMelody();
    sess.current = { start: Date.now(), targets: 0, firstTry: 0, lats: [] };
    for (const c of charsetFor(STAGES.length - 1)) startLevels.current[c] = levelOf(keys.current[c]);
    setSpec(nextRound(stage.current, keys.current, history.current, rng));
    setPhase('intro');
  }, [rng]);

  const finish = useCallback(() => {
    const s = sess.current;
    const log: SessionLog = {
      date: new Date().toISOString(),
      durationSec: Math.round((Date.now() - s.start) / 1000),
      targets: s.targets,
      firstTry: s.firstTry,
      cpm: cpmFrom(s.lats),
      regularity: regularityFrom(s.lats),
      stage: stage.current,
    };
    const ups: { k: string; lvl: Level }[] = [];
    for (const c of charsetFor(STAGES.length - 1)) {
      const lvl = levelOf(keys.current[c]);
      if (lvl > (startLevels.current[c] ?? 0)) ups.push({ k: c, lvl });
    }
    const prev = profile.sessions.map((x) => x.regularity ?? 0);
    const best = log.regularity !== null && prev.length > 0 && log.regularity > Math.max(...prev);
    if (s.targets > 0) persist({ sessions: [...profile.sessions, log].slice(-200) });
    setPaused(false);
    setSummary({ log, ups, best });
    setPhase('end');
    playFanfare();
  }, [persist, profile.sessions]);

  const onOutcome = useCallback((ch: string, firstTry: boolean, latency: number | null) => {
    keys.current = record(keys.current, ch, firstTry, latency);
    const s = sess.current;
    s.targets++;
    if (firstTry) s.firstTry++;
    if (latency !== null) s.lats.push(latency);
  }, []);

  const onItemDone = useCallback(() => {
    stars.current++;
  }, []);

  const onRoundDone = useCallback(() => {
    if (!spec) return;
    history.current.push(spec.kind);
    const before = stage.current;
    stage.current = advance(keys.current, before);
    persist();
    if (stage.current !== before) {
      playFanfare();
      setPhase('stageup');
      return;
    }
    const elapsed = (Date.now() - sess.current.start) / 60000;
    if (elapsed >= profile.settings.minutes && history.current.length >= 2) return finish();
    setSpec(nextRound(stage.current, keys.current, history.current, rng));
    setRoundN((n) => n + 1);
    setPhase('intro');
  }, [spec, persist, finish, profile.settings.minutes, rng]);

  // Rituel de départ : les deux index sur F et J en même temps.
  const down = useRef(new Set<string>());
  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (e.key === 'Escape') {
        if (phase === 'round') setPaused((p) => !p);
        else if (phase === 'ready') onExit();
        return;
      }
      if (phase === 'ready') {
        down.current.add(k);
        bump((n) => n + 1);
        if (down.current.has('f') && down.current.has('j')) begin();
      } else if (phase === 'intro') {
        if (e.key.length === 1 || e.key === 'Enter') {
          e.preventDefault();
          setPhase('round');
        }
      }
    };
    const ku = (e: KeyboardEvent) => {
      down.current.delete(e.key.toLowerCase());
      if (phase === 'ready') bump((n) => n + 1);
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, [phase, begin, onExit, rng]);

  if (phase === 'ready') {
    const f = down.current.has('f');
    const j = down.current.has('j');
    return (
      <main className="screen center-col ready">
        <h1 className="title">Installe-toi</h1>
        <ul className="posture">
          <li>
            <b>Pieds</b> posés à plat
          </li>
          <li>
            <b>Dos</b> droit, épaules relâchées
          </li>
          <li>
            <b>Yeux</b> sur l’écran, pas sur les mains
          </li>
        </ul>
        <p className="lead">Pose tes deux index sur les touches à bosse, puis appuie sur les deux en même temps.</p>
        <div className="fj">
          <span className={f ? 'on' : ''}>F</span>
          <span className={j ? 'on' : ''}>J</span>
        </div>
        <button className="link" onClick={begin}>
          Commencer sans le rituel
        </button>
        <button className="link" onClick={onExit}>
          Retour
        </button>
      </main>
    );
  }

  if (phase === 'intro' && spec) {
    const info = ROUND_INFO[spec.kind];
    const st = STAGES[stage.current];
    return (
      <main className="screen center-col intro" key={roundN}>
        <p className="eyebrow">{st.name}</p>
        <h1 className="title">{info.title}</h1>
        {spec.kind === 'eveil' && <p className="lead story">{st.story}</p>}
        <p className="lead">{info.hint}</p>
        {spec.newKeys && (
          <p className="newkeys">
            {spec.newKeys.map((k) => (
              <kbd key={k}>{k === ' ' ? 'espace' : k === SHIFT ? 'Maj' : k.toUpperCase()}</kbd>
            ))}
          </p>
        )}
        <p className="fineprint">Appuie sur une touche pour commencer</p>
      </main>
    );
  }

  if (phase === 'stageup') {
    const st = STAGES[stage.current];
    return (
      <main className="screen center-col stageup">
        <Firefly level={3} size={150} />
        <p className="eyebrow">Zone éclairée</p>
        <h1 className="title">{STAGES[stage.current - 1].name}</h1>
        <p className="lead">
          Toutes les lucioles de cette zone brillent. Le chemin s’ouvre vers <b>{st.name}</b>.
        </p>
        <button className="btn primary" autoFocus onClick={() => {
          setSpec(nextRound(stage.current, keys.current, history.current, rng));
          setRoundN((n) => n + 1);
          setPhase('intro');
        }}>
          Continuer (Entrée)
        </button>
      </main>
    );
  }

  if (phase === 'end' && summary) {
    const { log, ups, best } = summary;
    const acc = log.targets ? Math.round((log.firstTry / log.targets) * 100) : 0;
    return (
      <main className="screen center-col end">
        <Firefly level={3} size={120} />
        <h1 className="title">La nuit est finie</h1>
        <p className="lead">Les lucioles vont se reposer. Reviens demain : c’est en jouant un peu chaque jour que tes doigts apprennent.</p>
        <dl className="stats">
          <div>
            <dt>Touches trouvées du premier coup</dt>
            <dd>{acc} %</dd>
          </div>
          {log.regularity !== null && (
            <div>
              <dt>Régularité du rythme{best ? ' — ton record !' : ''}</dt>
              <dd>{log.regularity} %</dd>
            </div>
          )}
          {profile.settings.showSpeed && log.cpm > 0 && (
            <div>
              <dt>Vitesse</dt>
              <dd>{log.cpm} caractères/min</dd>
            </div>
          )}
        </dl>
        {ups.length > 0 && (
          <div className="ups">
            <p>Cette nuit, ces lucioles ont grandi :</p>
            <ul>
              {ups.map((u) => (
                <li key={u.k} className={`glow-${u.lvl}`}>
                  <kbd>{u.k === SHIFT ? 'Maj' : keyName(u.k).toUpperCase()}</kbd> {LEVEL_WORD[u.lvl]}
                </li>
              ))}
            </ul>
          </div>
        )}
        <button className="btn primary" autoFocus onClick={onExit}>
          Retour à l’île (Entrée)
        </button>
      </main>
    );
  }

  if (!spec) return null;
  return (
    <main className="screen play">
      <Round
        key={roundN}
        spec={spec}
        keys={keys.current}
        settings={profile.settings}
        strictCase={charsetFor(stage.current).has(SHIFT)}
        paused={paused}
        onOutcome={onOutcome}
        onItemDone={onItemDone}
        onDone={onRoundDone}
      />
      {paused && (
        <div className="overlay" role="dialog" aria-label="Pause">
          <div className="panel center-col">
            <h2>Pause</h2>
            <p>Secoue tes mains, respire. Ta progression est gardée.</p>
            <button className="btn primary" autoFocus onClick={() => setPaused(false)}>
              Reprendre
            </button>
            <button className="btn" onClick={finish}>
              Finir la nuit maintenant
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
