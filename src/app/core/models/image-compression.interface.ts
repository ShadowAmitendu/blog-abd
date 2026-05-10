/**
 * Configuration options for the image compression pipeline.
 * Allows callers to override defaults per-upload if needed.
 */
export interface ICompressionOptions {
  /** Maximum width in pixels (default: 1920). */
  readonly maxWidth?: number;
  /** Maximum height in pixels (default: 1080). */
  readonly maxHeight?: number;
  /** JPEG quality factor 0–1 (default: 0.82). */
  readonly quality?: number;
  /** Target maximum file size in kilobytes (KB). */
  readonly maxSizeKB?: number;
  /** Human-readable hint used to derive the output filename. */
  readonly filenameHint?: string;
}

/**
 * Result returned after attempting to compress an image.
 */
export interface ICompressionResult {
  /** The (possibly compressed) output file. */
  readonly file: File;
  /** Original file size in bytes. */
  readonly originalSize: number;
  /** Compressed file size in bytes. */
  readonly compressedSize: number;
  /** Whether compression actually occurred. */
  readonly wasCompressed: boolean;
}
