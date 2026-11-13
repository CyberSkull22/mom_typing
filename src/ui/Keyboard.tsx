import { KB_ROWS, KB_WIDTH, KEYS } from '../core/layout';
import type { Level } from '../core/types';

interface Props {
  /** Niveau de la luciole de chaque touche (carte de l'île). */
  levelOf?: (keyId: string) => Level | null;
  /** Touches à indiquer à l'enfant. */
  hint?: string[];
  /** Dernière touche enfoncée (n change à chaque frappe pour relancer l'animation). */
  pressed?: { id: string; ok: boolean; n: number } | null;
  fingers: boolean;
  blank?: boolean;
}

export default function Keyboard({ levelOf, hint = [], pressed, fingers, blank }: Props) {
  return (
    <div className={`kb ${blank ? 'kb-blank' : ''}`} aria-hidden="true">
      {KEYS.map((k) => {
        const lvl = levelOf ? levelOf(k.id) : null;
        const isHint = hint.includes(k.id);
        const isPressed = pressed?.id === k.id;
        const cls = [
          'key',
          k.id.startsWith('_') ? 'key-deco' : '',
          fingers && k.finger ? `f-${k.finger}` : '',
          lvl !== null ? `glow-${lvl}` : '',
          isHint ? 'key-hint' : '',
          isPressed ? (pressed!.ok ? 'key-ok' : 'key-miss') : '',
          k.id === 'f' || k.id === 'j' ? 'key-bump' : '',
        ].join(' ');
        return (
          <div
            key={isPressed ? `${k.id}-${pressed!.n}` : k.id}
            className={cls}
            style={{
              left: `${(k.x / KB_WIDTH) * 100}%`,
              top: `${(k.row / KB_ROWS) * 100}%`,
              width: `${(k.w / KB_WIDTH) * 100}%`,
              height: `${100 / KB_ROWS}%`,
            }}
          >
            <span className="keycap">
              {k.sub && <span className="key-sub">{k.sub}</span>}
              <span className="key-label">{k.label}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
