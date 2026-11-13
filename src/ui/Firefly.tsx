import type { Level } from '../core/types';

/** La luciole : endormie (0), éveillée (1), brillante (2), rayonnante (3). */
export default function Firefly({ level, size = 120, label }: { level: Level; size?: number; label?: string }) {
  const awake = level >= 1;
  return (
    <svg
      className={`firefly lvl-${level}`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={label ?? 'luciole'}
    >
      <circle className="ff-halo" cx="60" cy="72" r="46" />
      <g className="ff-wings">
        <ellipse cx="38" cy="50" rx="24" ry="12" transform="rotate(-28 38 50)" />
        <ellipse cx="82" cy="50" rx="24" ry="12" transform="rotate(28 82 50)" />
      </g>
      <ellipse className="ff-body" cx="60" cy="76" rx="17" ry="25" />
      <circle className="ff-head" cx="60" cy="46" r="13" />
      {awake ? (
        <>
          <circle cx="55" cy="45" r="2.6" fill="#fff" />
          <circle cx="65" cy="45" r="2.6" fill="#fff" />
        </>
      ) : (
        <path d="M51 46q4 3 8 0M61 46q4 3 8 0" stroke="#cfd6ff" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
      <path d="M54 35q-6-12-14-12M66 35q6-12 14-12" stroke="#5b6296" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
