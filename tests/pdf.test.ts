import { describe, expect, test } from "bun:test";
import { MAX_PDF_SIZE_BYTES } from "@/lib/config/ai";
import {
  formatFileSize,
  validatePdfBytes,
  validatePdfFile,
  validatePdfMetadata,
} from "@/lib/validation/pdf";

function createValidPdfBytes(extraBody = ""): Uint8Array {
  const content = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n${extraBody}\n%%EOF\n`;
  return new TextEncoder().encode(content);
}

describe("PDF validation", () => {
  test("accepts a valid PDF file with %PDF- header and %%EOF marker", async () => {
    const bytes = createValidPdfBytes("(Jane Doe Software Engineer)");
    const file = new File([bytes.slice()], "jane-doe.pdf", {
      type: "application/pdf",
    });

    const result = await validatePdfFile(file);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.fileName).toBe("jane-doe.pdf");
      expect(result.fileSize).toBe(bytes.byteLength);
      expect(result.sha256).toHaveLength(64);
    }
  });

  test("rejects non-PDF file extension", () => {
    const result = validatePdfMetadata({
      fileName: "resume.docx",
      mimeType: "application/pdf",
      byteLength: 1024,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("INVALID_EXTENSION");
    }
  });

  test("rejects unsupported MIME type", () => {
    const result = validatePdfMetadata({
      fileName: "resume.pdf",
      mimeType: "image/png",
      byteLength: 1024,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("INVALID_MIME_TYPE");
    }
  });

  test("rejects empty 0-byte file", () => {
    const result = validatePdfMetadata({
      fileName: "empty.pdf",
      mimeType: "application/pdf",
      byteLength: 0,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("EMPTY_FILE");
    }
  });

  test("rejects oversized PDF exceeding 10 MB", () => {
    const result = validatePdfMetadata({
      fileName: "huge.pdf",
      mimeType: "application/pdf",
      byteLength: MAX_PDF_SIZE_BYTES + 1,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("FILE_TOO_LARGE");
    }
  });

  test("rejects spoofed .pdf file without %PDF- magic bytes", async () => {
    const fakeBytes = new TextEncoder().encode("Not a real PDF file %%EOF");
    const file = new File([fakeBytes.slice()], "spoofed.pdf", {
      type: "application/pdf",
    });

    const result = await validatePdfFile(file);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("INVALID_MAGIC_BYTES");
    }
  });

  test("rejects truncated PDF missing %%EOF trailer", () => {
    const truncated = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<<>>\n");
    const result = validatePdfBytes(truncated);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("CORRUPTED_OR_TRUNCATED_PDF");
    }
  });

  test("formats file sizes cleanly", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(1_572_864)).toBe("1.50 MB");
  });
});
