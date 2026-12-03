import {
  ALLOWED_PDF_EXTENSION,
  ALLOWED_PDF_MIME,
  MAX_PDF_SIZE_BYTES,
  MAX_PDF_SIZE_LABEL,
} from "@/lib/config/ai";

export type PdfValidationErrorCode =
  | "EMPTY_FILE"
  | "FILE_TOO_LARGE"
  | "INVALID_EXTENSION"
  | "INVALID_MIME_TYPE"
  | "INVALID_MAGIC_BYTES"
  | "CORRUPTED_OR_TRUNCATED_PDF"
  | "READ_ERROR";

export interface PdfMetadataInput {
  fileName: string;
  mimeType: string;
  byteLength: number;
}

export interface PdfValidationFailure {
  ok: false;
  code: PdfValidationErrorCode;
  message: string;
}

export interface PdfBytesValidationSuccess {
  ok: true;
}

export interface PdfFileValidationSuccess {
  ok: true;
  file: File;
  fileName: string;
  fileSize: number;
  mimeType: string;
  sha256: string;
}

const PDF_MAGIC_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // %PDF-
const PDF_EOF_MARKER = [0x25, 0x25, 0x45, 0x4f, 0x46] as const; // %%EOF
const HEADER_SCAN_LIMIT = 1024;
const TRAILER_SCAN_LIMIT = 2048;

function findSequence(
  haystack: Uint8Array,
  needle: readonly number[],
  start: number,
  end: number
): number {
  const clampedStart = Math.max(0, start);
  const clampedEnd = Math.min(haystack.length, end);
  const limit = clampedEnd - needle.length;

  for (let i = clampedStart; i <= limit; i += 1) {
    let matched = true;
    for (let j = 0; j < needle.length; j += 1) {
      if (haystack[i + j] !== needle[j]) {
        matched = false;
        break;
      }
    }
    if (matched) {
      return i;
    }
  }
  return -1;
}

/**
 * Validates file name extension, MIME type, non-empty check, and size limits.
 */
export function validatePdfMetadata(
  input: PdfMetadataInput
): PdfBytesValidationSuccess | PdfValidationFailure {
  const normalizedName = input.fileName.trim().toLowerCase();

  if (!normalizedName.endsWith(ALLOWED_PDF_EXTENSION)) {
    return {
      ok: false,
      code: "INVALID_EXTENSION",
      message: "Only PDF files (.pdf) are supported.",
    };
  }

  // Some browsers leave file.type empty during drag-and-drop; reject explicit non-PDF types.
  const normalizedMime = input.mimeType.trim().toLowerCase();
  if (
    normalizedMime !== "" &&
    normalizedMime !== ALLOWED_PDF_MIME &&
    normalizedMime !== "application/x-pdf"
  ) {
    return {
      ok: false,
      code: "INVALID_MIME_TYPE",
      message: `Unsupported file type (${input.mimeType}). Please select a valid PDF document.`,
    };
  }

  if (input.byteLength <= 0) {
    return {
      ok: false,
      code: "EMPTY_FILE",
      message: "The selected PDF file is empty (0 bytes).",
    };
  }

  if (input.byteLength > MAX_PDF_SIZE_BYTES) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      message: `PDF exceeds the maximum allowed size of ${MAX_PDF_SIZE_LABEL}.`,
    };
  }

  return { ok: true };
}

/**
 * Validates raw PDF bytes for non-empty content, size limit, %PDF- header signature,
 * and %%EOF trailer marker. Safe for both browser and Node/Bun server execution.
 */
export function validatePdfBytes(
  bytes: Uint8Array
): PdfBytesValidationSuccess | PdfValidationFailure {
  if (bytes.byteLength <= 0) {
    return {
      ok: false,
      code: "EMPTY_FILE",
      message: "The PDF file contains no data.",
    };
  }

  if (bytes.byteLength > MAX_PDF_SIZE_BYTES) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      message: `PDF exceeds the maximum allowed size of ${MAX_PDF_SIZE_LABEL}.`,
    };
  }

  const headerIndex = findSequence(
    bytes,
    PDF_MAGIC_SIGNATURE,
    0,
    HEADER_SCAN_LIMIT
  );

  if (headerIndex === -1) {
    return {
      ok: false,
      code: "INVALID_MAGIC_BYTES",
      message:
        "Invalid PDF signature. The file does not appear to be a valid PDF document.",
    };
  }

  const trailerStart = Math.max(0, bytes.byteLength - TRAILER_SCAN_LIMIT);
  const eofIndex = findSequence(
    bytes,
    PDF_EOF_MARKER,
    trailerStart,
    bytes.byteLength
  );

  if (eofIndex === -1) {
    return {
      ok: false,
      code: "CORRUPTED_OR_TRUNCATED_PDF",
      message:
        "The PDF appears corrupted or incomplete (missing %%EOF end marker).",
    };
  }

  return { ok: true };
}

export async function computeSha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest("SHA-256", copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Full client-side PDF validation reading bytes, checking signature + trailer, and hashing.
 */
export async function validatePdfFile(
  file: File
): Promise<PdfFileValidationSuccess | PdfValidationFailure> {
  const metaCheck = validatePdfMetadata({
    fileName: file.name,
    mimeType: file.type,
    byteLength: file.size,
  });

  if (!metaCheck.ok) {
    return metaCheck;
  }

  let bytes: Uint8Array;
  try {
    const buffer = await file.arrayBuffer();
    bytes = new Uint8Array(buffer);
  } catch {
    return {
      ok: false,
      code: "READ_ERROR",
      message: "Unable to read the selected file from disk.",
    };
  }

  const bytesCheck = validatePdfBytes(bytes);
  if (!bytesCheck.ok) {
    return bytesCheck;
  }

  const sha256 = await computeSha256Hex(bytes);

  return {
    ok: true,
    file,
    fileName: file.name,
    fileSize: bytes.byteLength,
    mimeType: ALLOWED_PDF_MIME,
    sha256,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}
