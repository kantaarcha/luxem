// Subtle Web Audio API UI sound effects (zero external assets, instant playback)
// Designed to feel calm, tactile, and academic — like turning pages or soft desk clicks.

let ctx: AudioContext | null = null;
let sfxEnabled = true;

export function setSfxEnabled(enabled: boolean): void {
  sfxEnabled = enabled;
}

export function isSfxEnabled(): boolean {
  return sfxEnabled;
}

function getCtx(): AudioContext | null {
  if (!sfxEnabled || typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.06,
  delay = 0,
  endFreq?: number
): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + delay;

  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Soft tactile tick for buttons, tabs, sidebar items, and filters */
export function playClick(): void {
  playTone(540, 0.055, 'triangle', 0.045, 0, 320);
}

/** Airy card-flip sound for flashcards */
export function playFlip(): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;
  const bufferSize = Math.floor(c.sampleRate * 0.085);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    const env = Math.sin((i / bufferSize) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * env * 0.22;
  }

  const noise = c.createBufferSource();
  noise.buffer = buffer;

  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, now);
  filter.frequency.exponentialRampToValueAtTime(2200, now + 0.08);
  filter.Q.value = 1.2;

  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  noise.start(now);
}

/** Gentle low tap for "Again" */
export function playAgain(): void {
  playTone(280, 0.11, 'sine', 0.06, 0, 220);
  playTone(215, 0.14, 'sine', 0.05, 0.09, 190);
}

/** Soft pleasant chime for "Good" */
export function playGood(): void {
  playTone(440, 0.11, 'sine', 0.055, 0);
  playTone(554.37, 0.16, 'sine', 0.05, 0.075);
}

/** Warm ascending chime for "Easy" or completing a chapter */
export function playEasy(): void {
  playTone(523.25, 0.1, 'sine', 0.055, 0);
  playTone(659.25, 0.11, 'sine', 0.055, 0.065);
  playTone(783.99, 0.22, 'sine', 0.05, 0.13);
}

/** Quick triple-card riffle when shuffling flashcards */
export function playShuffle(): void {
  playTone(420, 0.04, 'triangle', 0.035, 0, 560);
  playTone(500, 0.04, 'triangle', 0.035, 0.055, 640);
  playTone(580, 0.05, 'triangle', 0.04, 0.11, 740);
}

/** Subtle pop when opening modals/drawers */
export function playOpen(): void {
  playTone(360, 0.07, 'sine', 0.04, 0, 520);
}
