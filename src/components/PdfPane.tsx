import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  FileUp,
  ZoomIn,
  ZoomOut,
  FileText,
  X,
  Maximize2,
  Scan,
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type FitMode = 'page' | 'width' | 'manual';

interface PdfPaneProps {
  chapterTitle: string;
  pdfFile: File | null;
  onSelectFile: (file: File | null) => void;
  initialPage: number;
  onPageChange: (page: number) => void;
}

function isPdfFile(file: File): boolean {
  return (
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')
  );
}

export const PdfPane: React.FC<PdfPaneProps> = ({
  chapterTitle,
  pdfFile,
  onSelectFile,
  initialPage,
  onPageChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [page, setPage] = useState<number>(initialPage || 1);
  const [pageInput, setPageInput] = useState<string>(String(initialPage || 1));
  const [scale, setScale] = useState<number>(1);
  const [fitMode, setFitMode] = useState<FitMode>('page');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Calculate scale so the entire page (or full width) fits cleanly inside the pane
  const computeFitScale = useCallback(
    async (doc: pdfjsLib.PDFDocumentProxy, pageNum: number, mode: FitMode) => {
      const container = containerRef.current;
      if (!container || mode === 'manual') return;
      const pdfPage = await doc.getPage(pageNum);
      const base = pdfPage.getViewport({ scale: 1 });
      const padX = 28;
      const padY = 28;
      const availW = Math.max(180, container.clientWidth - padX);
      const availH = Math.max(220, container.clientHeight - padY);

      const widthScale = availW / base.width;
      const heightScale = availH / base.height;

      const raw =
        mode === 'page' ? Math.min(widthScale, heightScale) : widthScale;
      const clamped = Math.min(2.4, Math.max(0.35, +raw.toFixed(3)));
      setScale(clamped);
    },
    []
  );

  // Load PDF document when file changes & destroy previous instance cleanly
  useEffect(() => {
    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }

    if (pdfDocRef.current) {
      pdfDocRef.current.destroy().catch(() => {});
      pdfDocRef.current = null;
    }

    if (!pdfFile) {
      setPdfDoc(null);
      setNumPages(0);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setFitMode('page');

    pdfFile
      .arrayBuffer()
      .then((buffer) => pdfjsLib.getDocument({ data: buffer }).promise)
      .then((doc) => {
        if (cancelled) {
          doc.destroy().catch(() => {});
          return;
        }
        pdfDocRef.current = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        const target = Math.min(Math.max(1, initialPage || 1), doc.numPages);
        setPage(target);
        setPageInput(String(target));
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.name === 'PasswordException'
            ? 'This PDF is password-protected and cannot be opened here.'
            : 'Could not render this PDF file. Please verify it is a valid, uncorrupted PDF.';
        setError(msg);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pdfFile]);

  // Clean up PDF document on unmount
  useEffect(() => {
    return () => {
      if (renderTaskRef.current) renderTaskRef.current.cancel();
      if (pdfDocRef.current) pdfDocRef.current.destroy().catch(() => {});
    };
  }, []);

  // Sync page when switching chapters with an already-loaded PDF
  useEffect(() => {
    if (pdfDoc && initialPage > 0) {
      const clamped = Math.min(Math.max(1, initialPage), pdfDoc.numPages);
      setPage(clamped);
      setPageInput(String(clamped));
    }
  }, [initialPage, pdfDoc]);

  // Auto-fit when doc, page, fitMode, or container size changes
  useEffect(() => {
    if (!pdfDoc || fitMode === 'manual') return;
    computeFitScale(pdfDoc, page, fitMode).catch(() => {});

    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => {
      computeFitScale(pdfDoc, page, fitMode).catch(() => {});
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [pdfDoc, page, fitMode, computeFitScale]);

  // Render current page onto canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let cancelled = false;
    const canvas = canvasRef.current;

    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }

    pdfDoc
      .getPage(page)
      .then((pdfPage) => {
        if (cancelled) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale });
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const task = pdfPage.render({
          canvas,
          canvasContext: ctx,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        });
        renderTaskRef.current = task;
        task.promise.catch(() => {
          // cancelled or interrupted render
        });
      })
      .catch(() => {
        if (!cancelled) {
          setError(`Could not render page ${page}.`);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, page, scale]);

  const goToPage = (next: number) => {
    if (!numPages) return;
    const clamped = Math.min(Math.max(1, next), numPages);
    setPage(clamped);
    setPageInput(String(clamped));
    onPageChange(clamped);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && isPdfFile(file)) {
      onSelectFile(file);
    } else if (file) {
      setError('Please drop a .pdf file.');
    }
  };

  const openPicker = () => fileInputRef.current?.click();

  return (
    <div
      className="flex h-full flex-col bg-[var(--bg-subtle)]"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && isPdfFile(f)) onSelectFile(f);
          e.target.value = '';
        }}
      />

      {/* Slim PDF toolbar */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg-surface)] px-3">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <span className="truncate text-xs font-medium text-[var(--ink-secondary)]">
            {pdfFile ? pdfFile.name : `PDF · ${chapterTitle}`}
          </span>
        </div>

        {pdfDoc ? (
          <div className="flex items-center gap-1">
            <button
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1}
              className="rounded-md p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-35"
              title="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = parseInt(pageInput, 10);
                if (!Number.isNaN(parsed)) goToPage(parsed);
              }}
              className="flex items-center gap-1 text-xs tabular-nums text-[var(--ink-muted)]"
            >
              <input
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={() => {
                  const parsed = parseInt(pageInput, 10);
                  if (!Number.isNaN(parsed)) goToPage(parsed);
                  else setPageInput(String(page));
                }}
                className="w-10 rounded border border-[var(--border)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-center text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <span>/ {numPages}</span>
            </form>
            <button
              onClick={() => goToPage(page + 1)}
              disabled={page >= numPages}
              className="rounded-md p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-35"
              title="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="mx-1 h-4 w-px bg-[var(--border)]" />

            <button
              onClick={() => {
                setFitMode('manual');
                setScale((s) => Math.max(0.35, +(s - 0.15).toFixed(2)));
              }}
              className="rounded-md p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center text-xs tabular-nums text-[var(--ink-muted)]">
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={() => {
                setFitMode('manual');
                setScale((s) => Math.min(2.4, +(s + 0.15).toFixed(2)));
              }}
              className="rounded-md p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>

            <button
              onClick={() => setFitMode('page')}
              className={`rounded-md p-1 transition ${
                fitMode === 'page'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
              title="Fit full page (A4)"
            >
              <Scan className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setFitMode('width')}
              className={`rounded-md p-1 transition ${
                fitMode === 'width'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
              title="Fit to pane width"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>

            <div className="mx-1 h-4 w-px bg-[var(--border)]" />

            <button
              onClick={openPicker}
              className="rounded-md px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
            >
              Replace
            </button>
            <button
              onClick={() => onSelectFile(null)}
              className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--danger)]"
              title="Close PDF"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={openPicker}
            className="flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            <FileUp className="h-3.5 w-3.5" />
            Open PDF
          </button>
        )}
      </div>

      {/* Viewer body */}
      <div
        ref={containerRef}
        className={`relative flex-1 overflow-auto p-3 ${
          isDragging ? 'bg-[var(--accent-soft)]/40 ring-2 ring-inset ring-[var(--accent)]' : ''
        }`}
      >
        {!pdfFile ? (
          <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--accent)]">
              <FileUp className="h-6 w-6" />
            </div>
            <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
              Open your local PDF book
            </h3>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              Drag and drop your <em>Schwätzt Dir Lëtzebuergesch? A1</em> PDF here, or pick it from your device.
              Files stay strictly inside your browser and are never uploaded.
            </p>
            <button
              onClick={openPicker}
              className="mt-5 flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
            >
              <FileUp className="h-4 w-4" />
              Choose PDF file
            </button>
            <p className="mt-4 text-xs tabular-nums text-[var(--ink-muted)]">
              Last saved page for {chapterTitle}: Page {initialPage || 1}
            </p>
          </div>
        ) : loading ? (
          <div className="flex h-full items-center justify-center text-sm text-[var(--ink-muted)]">
            Loading PDF document...
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <p className="max-w-sm text-sm text-[var(--danger)]">{error}</p>
            <button
              onClick={openPicker}
              className="rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
            >
              Try another file
            </button>
          </div>
        ) : (
          <div className="flex min-h-full w-full items-center justify-center">
            <div className="mx-auto w-fit overflow-hidden rounded-lg border border-[var(--border)] bg-white shadow-sm">
              <canvas ref={canvasRef} className="block" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
