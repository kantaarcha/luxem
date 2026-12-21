// Subtle, elegant Web Audio UI sound effects (no settings UI required)
// Sounds are intentionally quiet, warm, and short — tactile like soft paper/wood.

import type { FlashcardRating } from '../types';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  endFreq: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType = 'sine',
  delaySec = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio context errors gracefully
  }
}

/** Very soft, refined tactile tap for navigation, tabs, and selection. */
export function playSelect(): void {
  playTone(520, 420, 0.05, 0.028, 'sine');
}

/** Soft muted click for toggling completion or themes. */
export function playToggle(): void {
  playTone(620, 740, 0.06, 0.026, 'triangle');
}

/** Silky paper-like flip sound for Flashcards. */
export function playFlip(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Soft filtered noise burst simulating paper turn
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.065);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const env = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.35;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.065);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // Subtle soft body undertone
    playTone(340, 420, 0.055, 0.018, 'sine');
  } catch {
    playSelect();
  }
}

/** Warm harmonic feedback for flashcard ratings (Again / Good / Easy). */
export function playRate(rating: FlashcardRating): void {
  if (rating === 'again') {
    // Gentle soft low double-note
    playTone(330, 290, 0.09, 0.03, 'sine', 0);
  } else if (rating === 'good') {
    // Clean soft fifth
    playTone(440, 440, 0.11, 0.025, 'sine', 0);
    playTone(659.25, 659.25, 0.13, 0.02, 'sine', 0.045);
  } else {
    // Light warm major triad chime
    playTone(523.25, 523.25, 0.13, 0.024, 'sine', 0);
    playTone(659.25, 659.25, 0.15, 0.02, 'sine', 0.04);
    playTone(783.99, 783.99, 0.19, 0.018, 'sine', 0.08);
  }
}
