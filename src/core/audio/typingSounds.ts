import type { SoundProfile } from '../types';

export interface AudioConfig {
  enabled: boolean;
  volume: number; // 0-1
  soundProfile: SoundProfile;
}

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

interface SoundParams {
  frequency: number;
  duration: number; // seconds
  type: OscillatorType;
  fadeOut: number; // seconds
}

const PROFILES: Record<SoundProfile, { correct: SoundParams; error: SoundParams; completion: SoundParams[] }> = {
  standard: {
    correct: { frequency: 880, duration: 0.08, type: 'sine', fadeOut: 0.05 },
    error: { frequency: 220, duration: 0.12, type: 'triangle', fadeOut: 0.08 },
    completion: [
      { frequency: 523, duration: 0.15, type: 'sine', fadeOut: 0.1 },
      { frequency: 659, duration: 0.15, type: 'sine', fadeOut: 0.1 },
      { frequency: 784, duration: 0.3, type: 'sine', fadeOut: 0.2 },
    ],
  },
  doux: {
    correct: { frequency: 440, duration: 0.12, type: 'sine', fadeOut: 0.1 },
    error: { frequency: 180, duration: 0.15, type: 'sine', fadeOut: 0.12 },
    completion: [
      { frequency: 330, duration: 0.2, type: 'sine', fadeOut: 0.15 },
      { frequency: 392, duration: 0.2, type: 'sine', fadeOut: 0.15 },
      { frequency: 440, duration: 0.4, type: 'sine', fadeOut: 0.3 },
    ],
  },
  minimal: {
    // No per-keystroke sounds in minimal mode
    correct: { frequency: 0, duration: 0, type: 'sine', fadeOut: 0 },
    error: { frequency: 0, duration: 0, type: 'sine', fadeOut: 0 },
    completion: [
      { frequency: 440, duration: 0.2, type: 'sine', fadeOut: 0.15 },
      { frequency: 523, duration: 0.3, type: 'sine', fadeOut: 0.2 },
    ],
  },
};

function playTone(params: SoundParams, volume: number, startOffset = 0): void {
  if (params.frequency === 0 || params.duration === 0) return;

  const ctx = getAudioContext();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = params.type;
  oscillator.frequency.value = params.frequency;

  gainNode.gain.setValueAtTime(volume * 0.3, ctx.currentTime + startOffset);
  gainNode.gain.exponentialRampToValueAtTime(
    0.001,
    ctx.currentTime + startOffset + params.duration,
  );

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start(ctx.currentTime + startOffset);
  oscillator.stop(ctx.currentTime + startOffset + params.duration + params.fadeOut);
}

export function playCorrectSound(config: AudioConfig): void {
  if (!config.enabled) return;
  const profile = PROFILES[config.soundProfile];
  playTone(profile.correct, config.volume);
}

export function playErrorSound(config: AudioConfig): void {
  if (!config.enabled) return;
  const profile = PROFILES[config.soundProfile];
  playTone(profile.error, config.volume);
}

export function playCompletionSound(config: AudioConfig): void {
  if (!config.enabled) return;
  const profile = PROFILES[config.soundProfile];
  let offset = 0;
  for (const note of profile.completion) {
    playTone(note, config.volume, offset);
    offset += note.duration;
  }
}
