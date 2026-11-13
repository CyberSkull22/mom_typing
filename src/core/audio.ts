/**
 * Sons du jeu, entièrement synthétisés (aucun fichier audio à licencier).
 * Chaque frappe juste joue la note suivante d'une mélodie : c'est l'enfant qui mène le tempo.
 */

let ctx: AudioContext | null = null;
let enabled = true;
let voiceOn = true;
let step = 0;

// Gamme pentatonique majeure : n'importe quelle suite de notes y sonne juste.
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
const PHRASES = [
  [0, 2, 4, 2, 3, 5, 4, 2, 1, 3, 5, 3, 4, 6, 5, 3],
  [4, 3, 2, 0, 2, 3, 4, 5, 6, 5, 4, 2, 3, 2, 1, 0],
  [0, 4, 2, 5, 3, 6, 4, 7, 5, 4, 3, 2, 4, 2, 1, 0],
];
let phrase = PHRASES[0];

export function configureAudio(sound: boolean, voice: boolean): void {
  enabled = sound;
  voiceOn = voice;
}

/** À appeler depuis un geste de l'utilisateur (les navigateurs l'exigent). */
export function unlockAudio(): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', delay = 0): void {
  if (!enabled || !ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function newMelody(): void {
  phrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
  step = 0;
}

export function playNote(): void {
  const f = SCALE[phrase[step % phrase.length]];
  step++;
  tone(f, 0.5, 0.16, 'sine');
  tone(f * 2, 0.25, 0.04, 'triangle');
}

/** Petit accord quand un mot est terminé. */
export function playChord(): void {
  [0, 2, 4].forEach((d, i) => tone(SCALE[d] * 2, 0.7, 0.07, 'sine', i * 0.05));
}

/** Erreur : un son sourd et discret, jamais un buzzer. */
export function playMiss(): void {
  tone(110, 0.14, 0.07, 'triangle');
}

export function playFanfare(): void {
  [0, 2, 4, 5, 7].forEach((d, i) => tone(SCALE[d] * 2, 0.6, 0.09, 'sine', i * 0.11));
}

export function hasFrenchVoice(): boolean {
  if (typeof speechSynthesis === 'undefined') return false;
  return speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith('fr'));
}

export function speak(text: string): void {
  if (!voiceOn || typeof speechSynthesis === 'undefined') return;
  try {
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('fr'));
    if (!voice) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.9;
    speechSynthesis.speak(u);
  } catch {
    // La voix est un confort, jamais une condition.
  }
}
