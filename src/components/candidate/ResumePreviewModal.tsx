"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, Download, X } from "lucide-react";

interface ResumePreviewModalProps {
  file: File | null | undefined;
  fileName: string;
  isOpen: boolean;
  onClose: () => void;
}

export function ResumePreviewModal({
  file,
  fileName,
  isOpen,
  onClose,
}: ResumePreviewModalProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const downloadRef = useRef<HTMLAnchorElement | null>(null);
  const hasValidFile = Boolean(file && file.size > 0);

  useEffect(() => {
    if (!isOpen || !file || file.size <= 0) {
      return;
    }

    const url = URL.createObjectURL(file);
    const iframeEl = iframeRef.current;
    const downloadEl = downloadRef.current;

    if (iframeEl) {
      iframeEl.src = url;
    }
    if (downloadEl) {
      downloadEl.href = url;
    }

    return () => {
      if (iframeEl) {
        iframeEl.removeAttribute("src");
      }
      if (downloadEl) {
        downloadEl.removeAttribute("href");
      }
      URL.revokeObjectURL(url);
    };
  }, [isOpen, file]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4"
    >
      <div className="flex h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950 shadow-xl sm:h-[85vh]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
          <h2
            id="resume-preview-title"
            className="truncate text-sm font-semibold text-white"
          >
            Resume Preview — {fileName}
          </h2>

          <div className="flex items-center gap-2">
            {hasValidFile ? (
              <a
                ref={downloadRef}
                download={fileName}
                className="inline-flex items-center gap-1.5 rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download PDF
              </a>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex items-center gap-1 rounded border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Close
            </button>
          </div>
        </div>

        <div className="flex-1 bg-black">
          {hasValidFile ? (
            <iframe
              ref={iframeRef}
              title={`PDF Preview: ${fileName}`}
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6">
              <div className="flex max-w-md items-start gap-2 rounded-md border border-red-900 bg-red-950/60 p-4 text-sm text-red-200">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  The in-memory PDF file reference is unavailable or empty.
                  Re-upload the resume in a new session to preview it.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
