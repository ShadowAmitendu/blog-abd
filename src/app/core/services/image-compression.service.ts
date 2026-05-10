import { Injectable } from '@angular/core';

export interface CompressionResult {
  file: File;
  originalSize: number;
  compressedSize: number;
}

@Injectable({ providedIn: 'root' })
export class ImageCompressionService {
  /**
   * Maximum width to resize images to. Images wider than this will be
   * proportionally scaled down.
   */
  private readonly MAX_WIDTH = 1920;

  /**
   * Maximum height to resize images to. Images taller than this will be
   * proportionally scaled down.
   */
  private readonly MAX_HEIGHT = 1080;

  /**
   * JPEG quality factor (0–1). 0.82 strikes a good balance between
   * visual fidelity and file size.
   */
  private readonly QUALITY = 0.82;

  /**
   * Compresses any image File by:
   * 1. Decoding it onto an <img> element
   * 2. Down-scaling if either dimension exceeds MAX_WIDTH / MAX_HEIGHT
   * 3. Re-encoding as JPEG at the configured quality level
   *
   * Non-image files are returned unchanged.
   */
  async compress(file: File, filenameHint?: string): Promise<CompressionResult> {
    if (!file.type.startsWith('image/')) {
      return { file, originalSize: file.size, compressedSize: file.size };
    }

    const originalSize = file.size;

    const bitmap = await this.loadImage(file);

    let { width, height } = bitmap;

    // Down-scale proportionally to fit within MAX bounds
    if (width > this.MAX_WIDTH || height > this.MAX_HEIGHT) {
      const ratio = Math.min(this.MAX_WIDTH / width, this.MAX_HEIGHT / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      // Fallback: return the original file if canvas isn't available
      return { file, originalSize, compressedSize: file.size };
    }

    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', this.QUALITY)
    );

    if (!blob) {
      return { file, originalSize, compressedSize: file.size };
    }

    // If compression actually made it bigger (rare, tiny images), keep original
    if (blob.size >= originalSize && file.type === 'image/jpeg') {
      return { file, originalSize, compressedSize: file.size };
    }

    const baseName = filenameHint
      ? this.slugify(filenameHint)
      : file.name.replace(/\.[^.]+$/, '');
    const compressedFile = new File([blob], `${baseName}.jpg`, {
      type: 'image/jpeg',
    });

    return {
      file: compressedFile,
      originalSize,
      compressedSize: compressedFile.size,
    };
  }

  /**
   * Loads a File as an HTMLImageElement for canvas drawing.
   */
  private loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });
  }

  private slugify(text: string): string {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w\-]+/g, '')
      .replace(/\-\-+/g, '-');
  }
}
