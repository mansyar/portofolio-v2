import { describe, expect, it } from "vitest";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
  MAX_FILE_SIZE_MB,
  formatFileSize,
  isAllowedMimeType,
} from "../lib/validation";

/**
 * Pins the upload contract in `convex/lib/validation.ts`, which
 * `convex/mediaActions.ts` enforces on every upload (and `MediaUploader.tsx`
 * mirrors client-side): the exact MIME allowlist, the 10 MB cap, and the
 * human-readable sizes used in its error messages.
 */
describe("ALLOWED_MIME_TYPES", () => {
  it("is exactly the allowlist the upload action enforces", () => {
    // Adding a type is a security decision; this pin makes it a test change too.
    expect([...ALLOWED_MIME_TYPES]).toEqual([
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
      "image/svg+xml",
      "application/pdf",
    ]);
  });
});

describe("isAllowedMimeType", () => {
  it("accepts every allowlisted MIME type", () => {
    for (const mimeType of ALLOWED_MIME_TYPES) {
      expect(isAllowedMimeType(mimeType), mimeType).toBe(true);
    }
  });

  it("rejects plausible but unlisted upload types", () => {
    for (const mimeType of [
      "image/bmp",
      "image/tiff",
      "image/heic",
      "image/avif",
      "video/mp4",
      "audio/mpeg",
      "text/html",
      "text/plain",
      "application/zip",
      "application/octet-stream",
      "application/javascript",
    ]) {
      expect(isAllowedMimeType(mimeType), mimeType).toBe(false);
    }
  });

  it("rejects near misses instead of normalising them", () => {
    // The check is an exact allowlist match: browsers and the client-side
    // extension check supply canonical lowercase types, so anything else —
    // including the common "image/jpg" alias — must not slip through.
    for (const mimeType of [
      "image/jpg",
      "image/jpeg2",
      "image/jpeg;charset=utf-8",
      "image/jpeg ",
      " image/jpeg",
      "IMAGE/JPEG",
      "Image/Jpeg",
      "image/JPEG",
      "jpeg",
      "image/",
      "/jpeg",
      "image//jpeg",
      "application/pdf2",
      "application/x-pdf",
      "",
    ]) {
      expect(isAllowedMimeType(mimeType), mimeType).toBe(false);
    }
  });

  it("rejects non-string runtime input instead of throwing", () => {
    // The signature requires a string; the casts probe the runtime behaviour
    // for shaped-wrong values arriving from JS callers.
    for (const value of [null, undefined, 42, true, {}]) {
      const mimeType = value as unknown as string;
      expect(isAllowedMimeType(mimeType), String(value)).toBe(false);
    }
  });
});

describe("size limits", () => {
  it("pins the 10 MB cap and its megabyte twin", () => {
    expect(MAX_FILE_SIZE_MB).toBe(10);
    expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
    expect(MAX_FILE_SIZE).toBe(MAX_FILE_SIZE_MB * 1024 * 1024);
  });

  it("formats the cap the way the upload error message reports it", () => {
    // mediaActions rejects with `fileSize > MAX_FILE_SIZE`, so exactly
    // MAX_FILE_SIZE is the largest accepted upload and reads "10 MB".
    expect(formatFileSize(MAX_FILE_SIZE)).toBe("10 MB");
  });
});

describe("formatFileSize", () => {
  it("formats bytes, kilobytes, megabytes, and gigabytes", () => {
    const cases: Array<[number, string]> = [
      [0, "0 B"],
      [1, "1 B"],
      [512, "512 B"],
      [1023, "1023 B"],
      [1024, "1 KB"],
      [1536, "1.5 KB"],
      [10240, "10 KB"],
      [1048576, "1 MB"],
      [1572864, "1.5 MB"],
      [1073741824, "1 GB"],
      [2684354560, "2.5 GB"],
    ];

    for (const [bytes, expected] of cases) {
      expect(formatFileSize(bytes), `${bytes} bytes`).toBe(expected);
    }
  });

  it("rounds to one decimal place and drops a trailing .0", () => {
    expect(formatFileSize(1126)).toBe("1.1 KB");
    expect(formatFileSize(1025)).toBe("1 KB");
  });
});
