import { motion } from 'framer-motion';

interface TypingTextProps {
  targetText: string;
  position: number;
  /** Résultat de chaque caractère déjà tapé (aligné sur `position`, raccourci par Backspace) */
  results: boolean[];
  isYoung: boolean;
}

function charColor(index: number, position: number, results: boolean[]): string {
  if (index < position) return results[index] ? 'text-green-400' : 'text-red-400';
  if (index === position) return 'text-white';
  return 'text-white/30'; // pas encore tapé
}

export default function TypingText({ targetText, position, results, isYoung }: TypingTextProps) {
  return (
    <div
      className={`
        bg-white/10 backdrop-blur rounded-2xl p-6 mb-8 max-w-2xl w-full
        ${isYoung ? 'text-4xl tracking-widest' : 'text-2xl tracking-wide'}
        font-mono leading-relaxed text-center
      `}
    >
      {targetText.split('').map((char, i) => (
        <span key={i} className={`${charColor(i, position, results)} relative`}>
          {i === position && (
            <motion.span
              className="absolute -bottom-1 left-0 right-0 h-1 bg-yellow-400 rounded"
              layoutId="cursor"
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ repeat: Infinity, duration: 1 }}
            />
          )}
          {char === ' ' ? ' ' : char}
        </span>
      ))}
    </div>
  );
}
