import { Injectable } from '@angular/core';
import { ICompressionOptions, ICompressionResult } from '../models/image-compression.interface';

/** Default compression configuration. */
const DEFAULTS: Required<ICompressionOptions> = {
  maxWidth: 1920,
  maxHeight: 1080,
  quality: 0.82,
  maxSizeKB: 50,
  filenameHint: '',
};

/**
 * Client-side image compression service.
 *
 * Resizes and re-encodes images as JPEG using the Canvas API before
 * they are handed off to the storage layer. This reduces upload size
 * and ensures a consistent output format.
 *
 * Single Responsibility: image processing / compression only.
 */
@Injectable({ providedIn: 'root' })
export class ImageCompressionService {

  /**
   * Compresses an image file according to the given options.
   *
   * Non-image files are returned unchanged with `wasCompressed: false`.
   *
   * @param file     The raw image File from the user.
   * @param options  Optional overrides for max dimensions, quality, etc.
   * @returns        A result describing the compression outcome.
   */
  async compress(
    file: File,
    options: ICompressionOptions = {}
  ): Promise<ICompressionResult> {
    if (!file.type.startsWith('image/')) {
      return this.unchanged(file);
    }

    const config = { ...DEFAULTS, ...options };
    const originalSize = file.size;

    const bitmap = await this.loadImage(file);
    const { width, height } = this.calculateDimensions(
      bitmap.width,
      bitmap.height,
      config.maxWidth,
      config.maxHeight
    );

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return this.unchanged(file);
    }

    ctx.drawImage(bitmap, 0, 0, width, height);

    let currentWidth = width;
    let currentHeight = height;
    let currentQuality = config.quality;

    let blob = await this.canvasToBlob(canvas, currentQuality);
    if (!blob) {
      return this.unchanged(file);
    }

    if (config.maxSizeKB) {
      const targetBytes = config.maxSizeKB * 1024;
      let attempts = 0;

      while (blob.size > targetBytes && attempts < 8) {
        attempts++;
        if (currentQuality > 0.4) {
          // Reduce quality first
          currentQuality -= 0.1;
        } else {
          // If quality is already low, reduce dimensions by 20%
          currentWidth = Math.round(currentWidth * 0.8);
          currentHeight = Math.round(currentHeight * 0.8);
          
          canvas.width = currentWidth;
          canvas.height = currentHeight;
          ctx.drawImage(bitmap, 0, 0, currentWidth, currentHeight);
        }
        
        const newBlob = await this.canvasToBlob(canvas, currentQuality);
        if (newBlob) blob = newBlob;
      }
    }

    // If compression made the file larger (rare, tiny images), keep original
    if (blob.size >= originalSize && file.type === 'image/jpeg') {
      return this.unchanged(file);
    }

    const outputName = this.buildOutputName(file.name, config.filenameHint);
    const compressedFile = new File([blob], outputName, {
      type: 'image/jpeg',
    });

    return {
      file: compressedFile,
      originalSize,
      compressedSize: compressedFile.size,
      wasCompressed: true,
    };
  }

  // ─── Private Helpers ──────────────────────────────────────────

  /** Returns an unchanged result for the given file. */
  private unchanged(file: File): ICompressionResult {
    return {
      file,
      originalSize: file.size,
      compressedSize: file.size,
      wasCompressed: false,
    };
  }

  /**
   * Calculates output dimensions that fit within the max bounds
   * while preserving aspect ratio.
   */
  private calculateDimensions(
    srcWidth: number,
    srcHeight: number,
    maxWidth: number,
    maxHeight: number
  ): { width: number; height: number } {
    let width = srcWidth;
    let height = srcHeight;

    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    return { width, height };
  }

  /** Loads a File into an HTMLImageElement via object URL. */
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

  /** Wraps the callback-based `canvas.toBlob` in a Promise. */
  private canvasToBlob(
    canvas: HTMLCanvasElement,
    quality: number
  ): Promise<Blob | null> {
    return new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality)
    );
  }

  /**
   * Constructs the output filename, preferring the hint if provided.
   */
  private buildOutputName(
    originalName: string,
    filenameHint?: string
  ): string {
    const baseName = filenameHint
      ? this.slugify(filenameHint)
      : originalName.replace(/\.[^.]+$/, '');
    return `${baseName}.jpg`;
  }

  /** Converts text to a URL-safe slug. */
  private slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]+/g, '')
      .replace(/--+/g, '-');
  }
}
