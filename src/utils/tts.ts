// Luxembourgish pronunciation helper
// Google Translate TTS does not ship a dedicated Luxembourgish (`lb`) voice.
// Strategy:
// 1. Native Web Speech API if an `lb` voice is installed on the OS.
// 2. Native Web Speech API with German (`de-DE` / `de`) — closest West Central
//    Germanic accent for Luxembourgish consonants, `sch`, `ch`, `w`, `z`, and cadence.
// 3. Google Translate TTS with `tl=de` as fallback stream.
// Always pair with LOD.lu (official Luxembourgish dictionary) for native recordings.

let activeAudio: HTMLAudioElement | null = null;

export function getGoogleTranslateUrl(text: string): string {
  return `https://translate.google.com/?sl=lb&tl=en&text=${encodeURIComponent(text)}&op=translate`;
}

export function getGoogleTtsDeUrl(text: string): string {
  const cleaned = text.replace(/\s*\/\s*/g, ', ').replace(/\s+/g, ' ').trim();
  return `https://translate.google.com/translate_tts?ie=UTF-8&tl=de&client=tw-ob&q=${encodeURIComponent(cleaned)}`;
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
  source?: 'lb-native' | 'de-approx' | 'google-tts-de';
  error?: string;
}

function findBestVoice(): { voice: SpeechSynthesisVoice; source: 'lb-native' | 'de-approx' } | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const lbVoice = voices.find((v) => v.lang.toLowerCase().startsWith('lb'));
  if (lbVoice) return { voice: lbVoice, source: 'lb-native' };

  // Prefer de-DE (or any German voice — closest widely supported accent to Luxembourgish)
  const deExact = voices.find((v) => v.lang.toLowerCase() === 'de-de');
  if (deExact) return { voice: deExact, source: 'de-approx' };

  const deAny = voices.find((v) => v.lang.toLowerCase().startsWith('de'));
  if (deAny) return { voice: deAny, source: 'de-approx' };

  return null;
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

  // 1) Try native Web Speech API (lb first, then closest German accent `de`)
  const match = findBestVoice();
  if (match) {
    const ok = await new Promise<boolean>((resolve) => {
      try {
        const utter = new SpeechSynthesisUtterance(cleaned);
        utter.voice = match.voice;
        utter.lang = match.voice.lang;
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

  // 2) Fallback: Google Translate TTS using German (`tl=de`)
  try {
    const url = getGoogleTtsDeUrl(cleaned);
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

    return { ok: true, source: 'google-tts-de' };
  } catch {
    return {
      ok: false,
      error: 'Audio blocked by browser. Use LOD.lu for native Luxembourgish audio.',
    };
  }
}
