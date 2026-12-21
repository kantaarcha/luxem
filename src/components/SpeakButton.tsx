import React, { useState } from 'react';
import { Volume2, Loader2, ExternalLink } from 'lucide-react';
import {
  getLodUrl,
  getSproochmaschinnUrl,
  speakLuxembourgish,
  splitTermsForLod,
  stopSpeaking,
} from '../utils/tts';

interface SpeakButtonProps {
  text: string;
  label?: string;
  size?: 'sm' | 'md';
}

export const SpeakButton: React.FC<SpeakButtonProps> = ({
  text,
  label,
  size = 'sm',
}) => {
  const [status, setStatus] = useState<'idle' | 'playing' | 'fallback'>('idle');
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [missingTerms, setMissingTerms] = useState<string[]>([]);
  const [playedCount, setPlayedCount] = useState<number>(0);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();

    if (status === 'playing') {
      stopSpeaking();
      setProgressLabel(null);
      setStatus('idle');
      return;
    }

    setMissingTerms([]);
    setPlayedCount(0);
    setStatus('playing');

    const result = await speakLuxembourgish(text, (term, idx, total) => {
      if (total > 1) {
        setProgressLabel(`${idx}/${total} ${term}`);
      } else {
        setProgressLabel(null);
      }
    });

    setProgressLabel(null);

    if (result.ok && result.missingTerms.length === 0) {
      setPlayedCount(result.playedTerms.length);
      setStatus('idle');
    } else if (result.ok && result.missingTerms.length > 0) {
      // Partial playback: some terms played natively, show LOD links for the rest
      setPlayedCount(result.playedTerms.length);
      setMissingTerms(result.missingTerms);
      setStatus('fallback');
      setTimeout(() => setStatus('idle'), 7000);
    } else {
      // Nothing playable inline — stay SILENT (never play English), show LOD & Sproochmaschinn links
      const fallbackTerms =
        result.missingTerms.length > 0
          ? result.missingTerms
          : splitTermsForLod(text);
      setMissingTerms(fallbackTerms.slice(0, 3));
      setStatus('fallback');
      setTimeout(() => setStatus('idle'), 7000);
    }
  };

  const iconCls = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const padCls = size === 'sm' ? 'p-1' : 'p-1.5';

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <button
        type="button"
        onClick={handleClick}
        title={`Play native LOD.lu audio for “${text}” (no English fallback)`}
        aria-label={`Listen to ${text} on LOD.lu`}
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
        {progressLabel ? (
          <span className="pr-1 text-[10px] font-medium tabular-nums">
            {progressLabel}
          </span>
        ) : (
          label && <span className="pr-1 text-[11px] font-medium">{label}</span>
        )}
      </button>

      {status === 'idle' && playedCount > 0 && (
        <span className="text-[9px] font-medium uppercase tracking-wide text-[var(--success)]">
          LOD
        </span>
      )}

      {status === 'fallback' && (
        <span className="inline-flex flex-wrap items-center gap-1">
          {missingTerms.length > 0 ? (
            missingTerms.map((term) => (
              <a
                key={term}
                href={getLodUrl(term)}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-0.5 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)] hover:underline"
                title={`Open native audio for “${term}” on LOD.lu`}
              >
                LOD: {term}
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            ))
          ) : (
            <a
              href={getSproochmaschinnUrl()}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-0.5 rounded-full bg-[var(--warning-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--warning)] hover:underline"
              title="Open official Luxembourgish AI TTS (ZLS Sproochmaschinn)"
            >
              AI (LB)
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          )}
        </span>
      )}
    </span>
  );
};
