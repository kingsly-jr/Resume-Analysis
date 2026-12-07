export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_SIZE_LABEL = "10 MB";
export const ALLOWED_PDF_EXTENSION = ".pdf";
export const ALLOWED_PDF_MIME = "application/pdf";

/**
 * Centralized Gemini model configuration for resume analysis.
 * Primary model prioritizes fast, reliable multimodal PDF + JSON schema support,
 * with ordered fallbacks when a model experiences transient 503 demand spikes.
 */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
] as const;

export const UNRELIABLE_GEMINI_MODELS: ReadonlySet<string> = new Set([
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-3.7-flash",
  "gemini-3.8-flash",
]);

export const GEMINI_ATTEMPT_TIMEOUT_MS = 16_000;
export const GEMINI_INTERACTIVE_ATTEMPT_TIMEOUT_MS = 12_000;
export const GEMINI_INTERACTIVE_TOTAL_BUDGET_MS = 28_000;
export const GEMINI_ANALYSIS_ATTEMPT_TIMEOUT_MS = 16_000;
export const GEMINI_ANALYSIS_TOTAL_BUDGET_MS = 34_000;
export const GEMINI_TTS_ATTEMPT_TIMEOUT_MS = 12_000;
export const GEMINI_TTS_TOTAL_BUDGET_MS = 24_000;
export const GEMINI_ANALYSIS_MAX_OUTPUT_TOKENS = 8192;

export const DEFAULT_GEMINI_TTS_MODEL = "gemini-3.8-flash-tts";
export const GEMINI_TTS_FALLBACK_MODELS = [
  "gemini-3.8-flash-tts",
  "gemini-3.8-flash-lite-tts",
  "gemini-2.5-flash-preview-tts",
] as const;

export const FEMALE_GEMINI_VOICES = [
  {
    id: "Kore",
    label: "Kore",
    tone: "Firm, poised & professional (Default)",
  },
  {
    id: "Aoede",
    label: "Aoede",
    tone: "Warm & conversational",
  },
  {
    id: "Zephyr",
    label: "Zephyr",
    tone: "Bright & articulate",
  },
  {
    id: "Leda",
    label: "Leda",
    tone: "Clear & expressive",
  },
] as const;
