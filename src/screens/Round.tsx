import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyStat, RoundSpec, Settings } from '../core/types';
import { FINGER_NAMES, charInfo, keyDef, matches, readKey, shiftKeyFor, type DeadState } from '../core/layout';
import { charLevel } from '../core/mastery';
import { keyName } from '../core/curriculum';
import { playChord, playMiss, playNote, speak } from '../core/audio';
import { ROUND_INFO } from '../core/session';
import Keyboard from '../ui/Keyboard';
import Firefly from '../ui/Firefly';

interface Props {
  spec: RoundSpec;
  keys: Record<string, KeyStat>;
  settings: Settings;
  /** Les majuscules sont-elles déjà apprises (la casse compte alors). */
  strictCase: boolean;
  paused: boolean;
  onOutcome: (ch: string, firstTry: boolean, latencyMs: number | null) => void;
  onItemDone: () => void;
  onDone: () => void;
}

/** Délai avant d'indiquer la touche : immédiat pour une touche nouvelle, de plus en plus tard ensuite. */
const HINT_DELAY = [0, 0, 2000, 4000];
/** Nombre d'erreurs avant d'indiquer la touche, selon son niveau. */
const HINT_ERRORS = [0, 0, 1, 2];

export default function Round({ spec, keys, settings, strictCase, paused, onOutcome, onItemDone, onDone }: Props) {
  const [idx, setIdx] = useState(0);
  const [pos, setPos] = useState(0);
  const [errs, setErrs] = useState(0);
  const [hint, setHint] = useState(false);
  const [masked, setMasked] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [flow, setFlow] = useState(0);
  const [caps, setCaps] = useState(false);
  const [pressed, setPressed] = useState<{ id: string; ok: boolean; n: number } | null>(null);
  const [sparks, setSparks] = useState<{ id: number; x: number }[]>([]);
  const lastT = useRef(performance.now());
  const dead = useRef<DeadState>({ pending: null });
  const counter = useRef(0);

  const eveil = spec.kind === 'eveil';
  const echo = spec.kind === 'echo';
  const text = spec.items[idx] ?? '';
  const target = text[pos] ?? '';
  const level = target ? charLevel(keys, target) : 0;

  // Nouvel élément : on le dit à voix haute (éveil et écho) et on relance le chrono.
  useEffect(() => {
    lastT.current = performance.now();
    if (eveil) {
      if (spec.items[idx - 1] !== text) speak(keyName(text.toLowerCase()));
    } else if (echo) speak(text);
  }, [idx, text, eveil, echo, spec.items]);

  // Écho : le mot se cache après un temps de lecture généreux.
  const [maskTick, setMaskTick] = useState(0);
  useEffect(() => {
    if (!echo || paused) return;
    setMasked(false);
    const t = setTimeout(() => setMasked(true), maskTick === 0 ? 1200 + 450 * text.length : 2500);
    return () => clearTimeout(t);
  }, [echo, idx, maskTick, text.length, paused]);

  // Estompage du guidage : l'indice arrive plus tard quand la touche est mieux connue.
  useEffect(() => {
    if (eveil || level <= 1) {
      setHint(true);
      return;
    }
    setHint(false);
    if (paused) return;
    const t = setTimeout(() => setHint(true), HINT_DELAY[level]);
    return () => clearTimeout(t);
  }, [idx, pos, level, eveil, paused]);

  const handle = useCallback(
    (e: KeyboardEvent) => {
      if (paused || leaving) return;
      setCaps(e.getModifierState?.('CapsLock') ?? false);
      const ch = readKey(e, dead.current);
      if (ch === null) return;
      e.preventDefault();
      if (ch === 'Enter') {
        if (echo) setMaskTick((n) => n + 1);
        return;
      }
      const n = ++counter.current;
      const ok = matches(ch, target, strictCase);
      const info = charInfo(ok ? target : ch);
      const keyId = info ? info.keys[info.keys.length - 1] : '';
      setPressed({ id: keyId, ok, n });

      if (!ok) {
        playMiss();
        const ne = errs + 1;
        setErrs(ne);
        setFlow((f) => f * 0.5);
        if (ne >= HINT_ERRORS[level]) setHint(true);
        if (echo) setMaskTick((t) => t + 1);
        return;
      }

      const now = performance.now();
      // Le premier caractère d'un mot inclut le temps de lecture : on ne le chronomètre pas,
      // sauf en éveil où chercher la touche est justement ce qu'on mesure.
      const latency = pos > 0 || eveil ? now - lastT.current : null;
      lastT.current = now;
      onOutcome(target, errs === 0, latency);
      playNote();
      setFlow((f) => Math.min(1, f + (errs === 0 ? 0.08 : 0)));
      setSparks((s) => [...s.slice(-11), { id: n, x: 30 + Math.random() * 40 }]);
      setErrs(0);

      if (pos + 1 < text.length) {
        setPos(pos + 1);
        return;
      }
      playChord();
      onItemDone();
      setLeaving(true);
      setTimeout(
        () => {
          setLeaving(false);
          if (idx + 1 >= spec.items.length) onDone();
          else {
            setIdx(idx + 1);
            setPos(0);
            setMaskTick(0);
          }
        },
        eveil ? 260 : 520,
      );
    },
    [paused, leaving, target, strictCase, errs, level, echo, eveil, pos, text.length, idx, spec.items.length, onOutcome, onItemDone, onDone],
  );

  useEffect(() => {
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [handle]);

  // Touches à indiquer et doigt conseillé.
  const info = target ? charInfo(target) : null;
  const hintKeys = hint && info ? [...info.keys, ...(info.shift ? [shiftKeyFor(info.keys[0])] : [])] : [];
  const mainKey = info ? keyDef(info.keys[info.keys.length - 1]) : undefined;
  const fingerTip =
    hint && settings.fingers === 'guide' && mainKey?.finger
      ? `${info!.shift ? 'Majuscule + ' : ''}${info!.keys.length > 1 ? `${info!.keys[0]} puis ` : ''}${FINGER_NAMES[mainKey.finger]}`
      : '';
  const upper = settings.upper && !strictCase;
  const show = (c: string) => (upper ? c.toUpperCase() : c);

  return (
    <div className="round" style={{ ['--flow' as string]: flow }}>
      <header className="round-head">
        <span className="round-title">{ROUND_INFO[spec.kind].title}</span>
        <ol className="dots" aria-label={`Élément ${idx + 1} sur ${spec.items.length}`}>
          {(eveil ? [] : spec.items).map((_, i) => (
            <li key={i} className={i < idx ? 'done' : i === idx ? 'now' : ''} />
          ))}
        </ol>
        <span className="round-esc">Échap : pause</span>
      </header>

      <div className="stage-area">
        <div className="flow-glow" />
        {sparks.map((s) => (
          <i
            key={s.id}
            className="spark"
            style={{ left: `${s.x}%` }}
            onAnimationEnd={() => setSparks((all) => all.filter((x) => x.id !== s.id))}
          />
        ))}

        {eveil ? (
          <div className={`wake ${leaving ? 'wake-ok' : ''}`} key={idx}>
            <Firefly level={leaving ? 2 : errs > 0 ? 1 : 0} size={150} />
            <p className="wake-key">{target === ' ' ? 'espace' : target === target.toUpperCase() && target !== target.toLowerCase() ? target : target.toUpperCase()}</p>
            <p className="wake-cap">
              {info?.shift
                ? `Maintiens Majuscule, puis appuie sur ${target}`
                : info && info.keys.length > 1
                  ? `Appuie sur ^, relâche, puis sur ${info.keys[1].toUpperCase()}`
                  : target === ' '
                    ? 'La grande barre, avec ton pouce'
                    : target === 'f' || target === 'j'
                      ? 'Cherche la petite bosse avec ton index, sans regarder'
                      : 'Réveille la luciole'}
            </p>
            <p className="wake-count">
              {idx + 1} / {spec.items.length}
            </p>
          </div>
        ) : (
          <p className={`line ${leaving ? 'line-ok' : ''} ${spec.kind === 'histoire' ? 'line-long' : ''}`} key={idx} aria-live="polite">
            {[...text].map((c, i) => {
              const state = i < pos || leaving ? 'done' : i === pos ? 'cur' : 'todo';
              const hidden = echo && masked && state === 'todo' && c !== ' ';
              return (
                <span key={i} className={`ch ${state} ${state === 'cur' && errs > 0 ? 'err' : ''} ${c === ' ' ? 'sp' : ''}`}>
                  {hidden ? '•' : c === ' ' ? (state === 'cur' ? '␣' : ' ') : show(c)}
                </span>
              );
            })}
          </p>
        )}
        {echo && <p className="echo-tip">{masked ? 'Entrée pour revoir le mot' : 'Regarde bien…'}</p>}
        {caps && <p className="caps-warn">La touche Verr. Maj est allumée. Appuie dessus pour l’éteindre.</p>}
      </div>

      <div className="kb-wrap">
        <Keyboard hint={hintKeys} pressed={pressed} fingers={settings.fingers === 'guide'} blank={settings.kb === 'blank'} />
        <p className="finger-tip">{fingerTip || ' '}</p>
      </div>
    </div>
  );
}

