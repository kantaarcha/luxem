// Luxembourgish AI / Dictionary Speech helper
// Uses Google Translate TTS (`tl=lb`) with Web Speech API fallback when available,
// and provides direct LOD.lu (official Luxembourgish dictionary with native audio)
// and Google Translate URLs as reliable backups.

let activeAudio: HTMLAudioElement | null = null;

export function getGoogleTranslateUrl(text: string): string {
  return `https://translate.google.com/?sl=lb&tl=en&text=${encodeURIComponent(text)}&op=translate`;
}

export function getGoogleTtsUrl(text: string): string {
  // Clean slashes (e.g. "jo / neen" -> "jo, neen") for clearer speech
  const cleaned = text.replace(/\s*\/\s*/g, ', ').replace(/\s+/g, ' ').trim();
  return `https://translate.google.com/translate_tts?ie=UTF-8&tl=lb&client=tw-ob&q=${encodeURIComponent(cleaned)}`;
}

export function getLodUrl(text: string): string {
  // Strip articles or extra examples for cleaner dictionary lookup
  const firstTerm = text.split('/')[0].replace(/^(d’|d'|den|de|eng|een|e)\s+/i, '').trim();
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
  source?: 'google-tts' | 'webspeech';
  error?: string;
}

export async function speakLuxembourgish(
  text: string,
  rate = 0.95
): Promise<SpeakResult> {
  const cleaned = text.replace(/\s*\/\s*/g, ', ').trim();
  if (!cleaned) return { ok: false, error: 'Nothing to speak' };

  stopSpeaking();

  // 1) Try native Web Speech API only if the browser actually has a Luxembourgish voice
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const voices = window.speechSynthesis.getVoices();
    const lbVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith('lb')
    );
    if (lbVoice) {
      return new Promise((resolve) => {
        const utter = new SpeechSynthesisUtterance(cleaned);
        utter.voice = lbVoice;
        utter.lang = lbVoice.lang;
        utter.rate = rate;
        utter.onend = () => resolve({ ok: true, source: 'webspeech' });
        utter.onerror = () => resolve({ ok: false, error: 'Speech failed' });
        window.speechSynthesis.speak(utter);
      });
    }
  }

  // 2) Try Google Translate TTS (`tl=lb`)
  try {
    const url = getGoogleTtsUrl(cleaned);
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

    return { ok: true, source: 'google-tts' };
  } catch {
    return {
      ok: false,
      error: 'Direct TTS blocked by browser. Opening Google Translate / LOD.lu backup.',
    };
  }
}
