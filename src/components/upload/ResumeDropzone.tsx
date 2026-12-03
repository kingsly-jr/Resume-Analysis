"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { AlertCircle, ArrowUp, FileText, X } from "lucide-react";
import { MAX_PDF_SIZE_LABEL } from "@/lib/config/ai";
import {
  formatFileSize,
  validatePdfFile,
  type PdfFileValidationSuccess,
} from "@/lib/validation/pdf";
import styles from "@/components/upload/resume-dropzone.module.css";

interface StageResult {
  ok: boolean;
  errorMessage?: string;
}

interface ResumeDropzoneProps {
  onAnalyzeCandidates: (items: PdfFileValidationSuccess[]) => StageResult;
  onQueueCandidates: (items: PdfFileValidationSuccess[]) => StageResult;
  onClose?: () => void;
  isSubmitting?: boolean;
}

const PERIOD = 7;
const SHAKE = { x: [0, -7, 6, -4, 3, -1.5, 0] };

export function ResumeDropzone({
  onAnalyzeCandidates,
  onQueueCandidates,
  onClose,
  isSubmitting = false,
}: ResumeDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const edgeRef = useRef<SVGRectElement | null>(null);
  const dragDepth = useRef(0);
  const prefersReducedMotion = !!useReducedMotion();

  const [isDragging, setIsDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [stagedFiles, setStagedFiles] = useState<PdfFileValidationSuccess[]>(
    []
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(50);
  const glowSpring = { stiffness: 260, damping: 32, mass: 0.8 };
  const glowX = useSpring(pointerX, glowSpring);
  const glowY = useSpring(pointerY, glowSpring);
  const edgeLight = useMotionTemplate`radial-gradient(180px circle at ${glowX}% ${glowY}%, #ffffff, transparent 70%)`;
  const washLight = useMotionTemplate`radial-gradient(260px circle at ${glowX}% ${glowY}%, rgba(255, 255, 255, 0.06), transparent 70%)`;

  const shakeZone = () => {
    if (!prefersReducedMotion && zoneRef.current) {
      animate(zoneRef.current, SHAKE, { duration: 0.42, ease: "easeOut" });
    }
  };

  useLayoutEffect(() => {
    const zone = zoneRef.current;
    const edge = edgeRef.current;
    if (!zone || !edge) {
      return;
    }

    const fit = () => {
      const width = zone.offsetWidth - 1;
      const height = zone.offsetHeight - 1;
      const radius = Math.max(
        0,
        Math.min(
          parseFloat(getComputedStyle(zone).borderTopLeftRadius) - 0.5,
          width / 2,
          height / 2
        )
      );
      const perimeter =
        2 * (width + height) - 8 * radius + 2 * Math.PI * radius;
      edge.setAttribute("rx", String(radius));
      edge.setAttribute(
        "pathLength",
        String(Math.max(8, Math.round(perimeter / PERIOD)) * PERIOD)
      );
    };

    fit();
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(fit);
    observer?.observe(zone);
    return () => observer?.disconnect();
  }, []);

  const processIncomingFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) {
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);
    setIsValidating(true);

    try {
      const nextValid: PdfFileValidationSuccess[] = [];
      const errors: string[] = [];
      const existingHashes = new Set(stagedFiles.map((f) => f.sha256));

      for (const file of incoming) {
        const result = await validatePdfFile(file);
        if (!result.ok) {
          errors.push(`${file.name}: ${result.message}`);
          continue;
        }
        if (existingHashes.has(result.sha256)) {
          errors.push(`${file.name}: Already staged in upload list.`);
          continue;
        }
        existingHashes.add(result.sha256);
        nextValid.push(result);
      }

      if (nextValid.length > 0) {
        setStagedFiles((prev) => [...prev, ...nextValid]);
        setStatusMessage(
          nextValid.length === 1
            ? `Selected "${nextValid[0].fileName}" (${formatFileSize(nextValid[0].fileSize)}).`
            : `Selected ${nextValid.length} valid PDF files.`
        );
      }

      if (errors.length > 0) {
        setErrorMessage(errors.join(" "));
        shakeZone();
      }
    } finally {
      setIsValidating(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const processRef = useRef(processIncomingFiles);
  useLayoutEffect(() => {
    processRef.current = processIncomingFiles;
  });

  const pasteArmed = hovered || focusWithin;
  useEffect(() => {
    if (!pasteArmed) {
      return;
    }
    const onPaste = (event: globalThis.ClipboardEvent) => {
      const files = event.clipboardData?.files;
      if (!files?.length) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "input:not([type=file]), textarea, [contenteditable='true']"
        )
      ) {
        return;
      }
      event.preventDefault();
      void processRef.current(files);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [pasteArmed]);

  const trackPointer = (event: DragEvent<HTMLDivElement>) => {
    const zone = zoneRef.current;
    if (!zone) {
      return;
    }
    const box = zone.getBoundingClientRect();
    const x = ((event.clientX - box.left) / Math.max(1, box.width)) * 100;
    const y = ((event.clientY - box.top) / Math.max(1, box.height)) * 100;
    if (prefersReducedMotion || !isDragging) {
      pointerX.jump(x);
      pointerY.jump(y);
      glowX.jump(x);
      glowY.jump(y);
    } else {
      pointerX.set(x);
      pointerY.set(y);
    }
  };

  const carriesFiles = (event: DragEvent<HTMLDivElement>) =>
    Array.from(event.dataTransfer?.types ?? []).includes("Files");

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      void processIncomingFiles(event.target.files);
    }
  };

  const handleRemoveStaged = (sha256: string) => {
    setStagedFiles((prev) => prev.filter((item) => item.sha256 !== sha256));
    setErrorMessage(null);
    setStatusMessage(null);
  };

  const handleRowKeyDown = (
    event: KeyboardEvent<HTMLLIElement>,
    sha256: string
  ) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      handleRemoveStaged(sha256);
    }
  };

  const handleSubmit = (
    mode: "analyze" | "queue",
    subset?: PdfFileValidationSuccess[]
  ) => {
    const targets = subset ?? stagedFiles;
    if (targets.length === 0) {
      return;
    }

    setErrorMessage(null);
    const result =
      mode === "analyze"
        ? onAnalyzeCandidates(targets)
        : onQueueCandidates(targets);

    if (!result.ok) {
      setErrorMessage(
        result.errorMessage ?? "Unable to add resume(s) to current session."
      );
      shakeZone();
      return;
    }

    const submittedHashes = new Set(targets.map((t) => t.sha256));
    setStagedFiles((prev) =>
      prev.filter((item) => !submittedHashes.has(item.sha256))
    );
    setStatusMessage(null);
  };

  const busy = isValidating || isSubmitting;

  return (
    <section
      aria-label="Resume PDF upload"
      className={styles.wrapper}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocusWithin(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocusWithin(false);
        }
      }}
    >
      {onClose ? (
        <div className="mb-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload section"
            className="inline-flex items-center gap-1 rounded-md border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Close
          </button>
        </div>
      ) : null}

      <input
        ref={inputRef}
        id="resume-pdf-input"
        type="file"
        accept=".pdf,application/pdf"
        multiple
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleInputChange}
        disabled={busy}
        className="sr-only"
      />

      {/* Single-border Arc FileDropzone with perimeter SVG dashed edge + pointer glow */}
      <div
        ref={zoneRef}
        className={`${styles.dropzone} ${isDragging ? styles.dragging : ""}`}
        onDragEnter={(event) => {
          if (!carriesFiles(event)) return;
          event.preventDefault();
          if (!dragDepth.current) trackPointer(event);
          dragDepth.current += 1;
          setIsDragging(true);
        }}
        onDragOver={(event) => {
          if (!carriesFiles(event)) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
          trackPointer(event);
        }}
        onDragLeave={(event) => {
          if (!carriesFiles(event)) return;
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (!dragDepth.current) setIsDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          dragDepth.current = 0;
          setIsDragging(false);
          if (event.dataTransfer.files?.length) {
            void processIncomingFiles(event.dataTransfer.files);
          }
        }}
      >
        <motion.span
          className={styles.wash}
          style={{ backgroundImage: washLight }}
          aria-hidden="true"
        />
        <svg className={styles.edge} aria-hidden="true">
          <rect ref={edgeRef} width="100%" height="100%" rx={23.5} pathLength={1358} />
        </svg>
        <motion.span
          className={styles.glow}
          style={{ backgroundImage: edgeLight }}
          aria-hidden="true"
        />

        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className={styles.trigger}
        >
          <span className={styles.sheets} aria-hidden="true">
            <span className={styles.sheet} data-sheet="back" />
            <span className={styles.sheet} data-sheet="side" />
            <span className={styles.sheet} data-sheet="front">
              <ArrowUp size={14} strokeWidth={2} />
            </span>
          </span>

          <strong className="text-sm font-semibold text-white">
            {isValidating
              ? "Validating PDF files..."
              : isDragging
                ? "Drop to add resumes"
                : "Add candidate resumes"}
          </strong>
          <span className="mt-1.5 text-sm text-neutral-300">
            Drop, paste, or choose files from your device
          </span>
          <small className="mt-1.5 text-xs text-neutral-500">
            PDF resumes up to {MAX_PDF_SIZE_LABEL}.
          </small>
        </button>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-md border border-red-900 bg-red-950/60 px-3.5 py-2.5 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div role="status" aria-live="polite" className="sr-only">
        {statusMessage ?? ""}
      </div>

      {stagedFiles.length > 0 ? (
        <div className="mt-3 space-y-3">
          <ul className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-950">
            <AnimatePresence initial={false}>
              {stagedFiles.map((item) => (
                <motion.li
                  key={item.sha256}
                  tabIndex={0}
                  onKeyDown={(e) => handleRowKeyDown(e, item.sha256)}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-col gap-3 px-3.5 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white sm:flex-row sm:items-center sm:justify-between sm:px-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText
                      className="h-4 w-4 shrink-0 text-neutral-300"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {item.fileName}
                      </p>
                      <p className="text-xs text-neutral-400">
                        {formatFileSize(item.fileSize)} • Ready for analysis
                      </p>
                    </div>
                  </div>

                  <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveStaged(item.sha256)}
                      disabled={busy}
                      aria-label={`Remove ${item.fileName}`}
                      className="inline-flex items-center justify-center gap-1 rounded border border-neutral-700 bg-neutral-900 px-2.5 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50 sm:py-1"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                    {stagedFiles.length === 1 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSubmit("queue", [item])}
                          disabled={busy}
                          className="rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50 sm:py-1"
                        >
                          Queue Only
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSubmit("analyze", [item])}
                          disabled={busy}
                          className="flex-1 rounded bg-white px-3.5 py-2 text-xs font-medium text-black hover:bg-neutral-200 disabled:opacity-50 sm:flex-initial sm:py-1"
                        >
                          Analyze Resume
                        </button>
                      </>
                    ) : null}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          {stagedFiles.length > 1 ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleSubmit("queue")}
                disabled={busy}
                className="rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                Queue All ({stagedFiles.length})
              </button>
              <button
                type="button"
                onClick={() => handleSubmit("analyze")}
                disabled={busy}
                className="rounded-md bg-white px-4 py-1.5 text-xs font-medium text-black hover:bg-neutral-200 disabled:opacity-50"
              >
                Analyze All ({stagedFiles.length})
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
