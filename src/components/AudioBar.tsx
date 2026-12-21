import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  Repeat,
  Upload,
  ExternalLink,
  X,
  SkipBack,
  SkipForward,
  AlertCircle,
} from 'lucide-react';

interface AudioBarProps {
  chapterTitle: string;
  audioRange: string;
  sdlUrl: string;
  playlist: File[];
  onSelectPlaylist: (files: File[]) => void;
}

const SPEEDS = [0.75, 0.9, 1, 1.25];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AudioBar: React.FC<AudioBarProps> = ({
  chapterTitle,
  audioRange,
  sdlUrl,
  playlist,
  onSelectPlaylist,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [trackIndex, setTrackIndex] = useState(0);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  const safeIndex = playlist.length > 0 ? Math.min(trackIndex, playlist.length - 1) : 0;
  const currentFile = playlist[safeIndex] ?? null;

  useEffect(() => {
    setTrackIndex(0);
  }, [playlist]);

  useEffect(() => {
    setAudioError(null);
    if (!currentFile) {
      setObjectUrl(null);
      setPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setLoopA(null);
      setLoopB(null);
      return;
    }
    const url = URL.createObjectURL(currentFile);
    setObjectUrl(url);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setLoopA(null);
    setLoopB(null);
    return () => URL.revokeObjectURL(url);
  }, [currentFile]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed, objectUrl]);

  // Keyboard shortcuts (Space, Left/Right, [, ]) when not typing
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!audioRef.current || !objectUrl) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(5);
      } else if (e.key === '[') {
        setLoopA(audioRef.current.currentTime);
      } else if (e.key === ']') {
        setLoopB(audioRef.current.currentTime);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    setAudioError(null);
    if (el.paused) {
      el.play().catch(() => {
        setAudioError('Playback failed. Click play again or try MP3/WAV.');
      });
    } else {
      el.pause();
    }
  };

  const seekBy = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.min(Math.max(0, el.currentTime + delta), duration || 0);
  };

  const handleTimeUpdate = () => {
    const el = audioRef.current;
    if (!el) return;
    const t = el.currentTime;
    setCurrentTime(t);
    if (loopA !== null && loopB !== null && loopB > loopA && t >= loopB) {
      el.currentTime = loopA;
    }
  };

  const cycleLoop = () => {
    if (loopA === null) {
      setLoopA(currentTime);
    } else if (loopB === null) {
      if (currentTime > loopA + 0.3) setLoopB(currentTime);
    } else {
      setLoopA(null);
      setLoopB(null);
    }
  };

  const handlePickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) {
      // Natural numeric sort so Audio 2 comes before Audio 10
      const sorted = files.sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
      );
      onSelectPlaylist(sorted);
    }
    e.target.value = '';
  };

  const hasLoop = loopA !== null && loopB !== null && loopB > loopA;

  return (
    <div className="shrink-0 border-t border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.wav,.m4a,.ogg"
        className="hidden"
        onChange={handlePickFiles}
      />

      {objectUrl && (
        <audio
          ref={audioRef}
          src={objectUrl}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            if (safeIndex < playlist.length - 1) {
              setTrackIndex((i) => i + 1);
            }
          }}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={handleTimeUpdate}
          onError={() =>
            setAudioError('Unsupported or unreadable audio file format.')
          }
        />
      )}

      {audioError && (
        <div className="mb-1.5 flex items-center gap-1.5 rounded-lg bg-[var(--danger-soft)] px-2.5 py-1 text-xs text-[var(--danger)]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{audioError}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Track info / playlist selector */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <Volume2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            {currentFile && playlist.length > 1 ? (
              <select
                value={safeIndex}
                onChange={(e) => setTrackIndex(Number(e.target.value))}
                className="max-w-[220px] truncate rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] py-1 pl-2.5 pr-7 text-xs font-medium text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                {playlist.map((f, idx) => (
                  <option key={`${f.name}-${idx}`} value={idx}>
                    {idx + 1}/{playlist.length} · {f.name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="max-w-[220px] truncate text-xs font-semibold text-[var(--ink-primary)]">
                {currentFile
                  ? currentFile.name
                  : `${chapterTitle} Audio (${audioRange})`}
              </p>
            )}
            <p className="truncate text-[11px] text-[var(--ink-muted)]">
              {currentFile
                ? 'Space: play/pause · ←/→: ±5s · [ / ]: A-B loop'
                : 'Select one or multiple MP3/WAV tracks, or open sdl.inll.lu'}
            </p>
          </div>
        </div>

        {/* Center controls */}
        {objectUrl ? (
          <div className="flex min-w-[260px] flex-1 items-center justify-center gap-1.5">
            {playlist.length > 1 && (
              <button
                onClick={() => setTrackIndex((i) => Math.max(0, i - 1))}
                disabled={safeIndex <= 0}
                className="rounded-md p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-30"
                title="Previous track"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              onClick={() => seekBy(-5)}
              className="rounded-md p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              title="Back 5s (←)"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              onClick={togglePlay}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
              title="Play / Pause (Space)"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>
            <button
              onClick={() => seekBy(5)}
              className="rounded-md p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              title="Forward 5s (→)"
            >
              <RotateCw className="h-4 w-4" />
            </button>
            {playlist.length > 1 && (
              <button
                onClick={() => setTrackIndex((i) => Math.min(playlist.length - 1, i + 1))}
                disabled={safeIndex >= playlist.length - 1}
                className="rounded-md p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-30"
                title="Next track"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            )}

            <span className="ml-1 w-10 text-right text-xs tabular-nums text-[var(--ink-muted)]">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={currentTime}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (audioRef.current) audioRef.current.currentTime = v;
                setCurrentTime(v);
              }}
              className="h-1.5 max-w-xs flex-1 cursor-pointer accent-[var(--accent)]"
            />
            <span className="w-10 text-xs tabular-nums text-[var(--ink-muted)]">
              {formatTime(duration)}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => inputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              <Upload className="h-3.5 w-3.5" />
              Load audio track(s)
            </button>
            <a
              href={sdlUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              sdl.inll.lu
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* Right controls: Speed & A-B Loop */}
        {objectUrl && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                const idx = SPEEDS.indexOf(speed);
                setSpeed(SPEEDS[(idx + 1) % SPEEDS.length]);
              }}
              className="rounded-md border border-[var(--border)] px-2 py-1 text-xs font-medium tabular-nums text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              title="Playback speed"
            >
              {speed}x
            </button>
            <button
              onClick={cycleLoop}
              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition ${
                loopA !== null
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
              title="Set A-B loop points"
            >
              <Repeat className="h-3 w-3" />
              {hasLoop
                ? `${formatTime(loopA!)}–${formatTime(loopB!)}`
                : loopA !== null
                  ? `A:${formatTime(loopA)}`
                  : 'Loop'}
            </button>
            <button
              onClick={() => inputRef.current?.click()}
              className="rounded-md px-2 py-1 text-xs text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
              title="Replace audio tracks"
            >
              Change
            </button>
            <button
              onClick={() => onSelectPlaylist([])}
              className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--danger)]"
              title="Clear playlist"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
