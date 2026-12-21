import React, { useState } from 'react';
import { Volume2, Loader2, ExternalLink } from 'lucide-react';
import {
  getLodUrl,
  getSproochmaschinnUrl,
  speakLuxembourgish,
  stopSpeaking,
  type SpeakResult,
} from '../utils/tts';

interface SpeakButtonProps {
  text: string;
  label?: string;
  size?: 'sm' | 'md';
  rate?: number;
}

export const SpeakButton: React.FC<SpeakButtonProps> = ({
  text,
  label,
  size = 'sm',
  rate = 0.92,
}) => {
  const [status, setStatus] = useState<'idle' | 'playing' | 'fallback'>('idle');
  const [lastSource, setLastSource] = useState<SpeakResult['source'] | null>(null);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();

    if (status === 'playing') {
      stopSpeaking();
      setStatus('idle');
      return;
    }

    setStatus('playing');
    const result = await speakLuxembourgish(text, rate);
    if (result.ok) {
      setLastSource(result.source ?? null);
      setStatus('idle');
    } else {
      setStatus('fallback');
      setTimeout(() => setStatus('idle'), 6500);
    }
  };

  const iconCls = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const padCls = size === 'sm' ? 'p-1' : 'p-1.5';

  const sourceNote =
    lastSource === 'lod-native'
      ? 'Native LOD.lu'
      : lastSource === 'lb-webspeech'
        ? 'LB voice'
        : lastSource === 'de-webspeech' || lastSource === 'de-google-tts'
          ? 'DE approx'
          : null;

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={handleClick}
        title={`Listen to “${text}” (LOD.lu native → German approx, never English)`}
        aria-label={`Listen to ${text}`}
        className={`inline-flex items-center gap-1 rounded-full transition ${padCls} ${
          status === 'playing'
            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent)]'
        }`}
      >
        {status === 'playing' ? (
          <Loader2 className={`${iconCls} animate-spin`} />
        ) : (
          <Volume2 className={iconCls} />
        )}
        {label && <span className="pr-1 text-[11px] font-medium">{label}</span>}
      </button>

      {status === 'idle' && sourceNote && (
        <span className="text-[9px] font-medium uppercase tracking-wide text-[var(--ink-muted)]">
          {sourceNote}
        </span>
      )}

      {status === 'fallback' && (
        <span className="inline-flex items-center gap-1">
          <a
            href={getLodUrl(text)}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-0.5 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)] hover:underline"
            title="Native human Luxembourgish audio on LOD.lu"
          >
            LOD
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
          <a
            href={getSproochmaschinnUrl()}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-0.5 rounded-full bg-[var(--warning-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--warning)] hover:underline"
            title="Official Luxembourgish AI TTS (ZLS Sproochmaschinn)"
          >
            AI (LB)
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </span>
      )}
    </span>
  );
};
