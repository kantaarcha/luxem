// Luxembourgish pronunciation helper (using German `de` as closest accent)
// Strategy:
// 1. Wait briefly for Web Speech API voices to load (`voiceschanged`).
// 2. If a German (`de-DE` / `de`) voice is available locally, speak strictly with `lang='de-DE'`.
// 3. Otherwise stream Google Translate TTS strictly with `tl=de` (tries `tw-ob`, then `gtx`).
// 4. Never fall back to English default voice.

let activeAudio: HTMLAudioElement | null = null;

export function getGoogleTranslateUrl(text: string): string {
  const cleaned = text.replace(/\s*\/\s*/g, ', ').replace(/\s+/g, ' ').trim();
  return `https://translate.google.com/?sl=de&tl=en&text=${encodeURIComponent(cleaned)}&op=translate`;
}

export function getGoogleTtsDeUrl(
  text: string,
  client: 'tw-ob' | 'gtx' = 'tw-ob'
): string {
  const cleaned = text.replace(/\s*\/\s*/g, ', ').replace(/\s+/g, ' ').trim();
  return `https://translate.google.com/translate_tts?ie=UTF-8&tl=de&client=${client}&q=${encodeURIComponent(cleaned)}`;
}

export function getLodUrl(text: string): string {
  const firstTerm = text
    .split('/')[0]
    .replace(/^(d’|d'|den|de|eng|een|e)\s+/i, '')
    .trim();
  return `https://lod.lu/en/?q=${encodeURIComponent(firstTerm)}`;
}

export function stopSpeaking(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeakResult {
  ok: boolean;
  source?: 'lb-native' | 'de-webspeech' | 'de-google-tts';
  error?: string;
}

async function getVoicesAsync(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return existing;

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener('voiceschanged', finish, { once: true });
    setTimeout(finish, 600);
  });
}

function pickGermanOrLbVoice(
  voices: SpeechSynthesisVoice[]
): { voice: SpeechSynthesisVoice; source: 'lb-native' | 'de-webspeech' } | null {
  const lb = voices.find((v) => v.lang.toLowerCase().startsWith('lb'));
  if (lb) return { voice: lb, source: 'lb-native' };

  const deDE = voices.find((v) => v.lang.toLowerCase() === 'de-de');
  if (deDE) return { voice: deDE, source: 'de-webspeech' };

  const deAny = voices.find((v) => v.lang.toLowerCase().startsWith('de'));
  if (deAny) return { voice: deAny, source: 'de-webspeech' };

  return null;
}

async function playAudioUrl(url: string, rate: number): Promise<void> {
  const audio = new Audio(url);
  audio.playbackRate = rate;
  activeAudio = audio;

  await new Promise<void>((resolve, reject) => {
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      resolve();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      reject(new Error('Audio blocked or unavailable'));
    };
    audio.play().catch(reject);
  });
}

export async function speakLuxembourgish(
  text: string,
  rate = 0.9
): Promise<SpeakResult> {
  const cleaned = text
    .replace(/\s*\/\s*/g, ', ')
    .replace(/d’/g, 'd ')
    .replace(/d'/g, 'd ')
    .trim();
  if (!cleaned) return { ok: false, error: 'Nothing to speak' };

  stopSpeaking();

  // 1) Try native Web Speech API strictly with `lb` or `de` (never default English voice)
  const voices = await getVoicesAsync();
  const match = pickGermanOrLbVoice(voices);
  if (match) {
    const ok = await new Promise<boolean>((resolve) => {
      try {
        const utter = new SpeechSynthesisUtterance(cleaned);
        utter.voice = match.voice;
        utter.lang = match.source === 'lb-native' ? match.voice.lang : 'de-DE';
        utter.rate = rate;
        utter.onend = () => resolve(true);
        utter.onerror = () => resolve(false);
        window.speechSynthesis.speak(utter);
      } catch {
        resolve(false);
      }
    });
    if (ok) return { ok: true, source: match.source };
  }

  // 2) Fallback: Google Translate TTS strictly using German (`tl=de`)
  for (const client of ['tw-ob', 'gtx'] as const) {
    try {
      await playAudioUrl(getGoogleTtsDeUrl(cleaned, client), rate);
      return { ok: true, source: 'de-google-tts' };
    } catch {
      // try next client
    }
  }

  return {
    ok: false,
    error: 'Direct TTS blocked. Open German voice on Google Translate or native audio on LOD.lu.',
  };
}
