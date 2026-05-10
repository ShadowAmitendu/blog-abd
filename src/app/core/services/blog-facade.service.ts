import { Injectable } from '@angular/core';
import { PostRepository } from './post-repository.service';
import { PostMapper } from './post-mapper.service';
import { StorageService } from './storage.service';
import { ImageCompressionService } from './image-compression.service';
import { IBlogPost, ICreatePostPayload, IUpdatePostPayload } from '../models/blog-post.interface';
import { ICompressionOptions } from '../models/image-compression.interface';

/**
 * High-level facade for all blog-related operations.
 *
 * Orchestrates:
 *  - `PostRepository`          — raw CRUD against Appwrite DB
 *  - `PostMapper`              — document → view-model transformation
 *  - `StorageService`          — file upload / delete
 *  - `ImageCompressionService` — client-side image optimisation
 *
 * Components should inject **this** class, not the lower-level services.
 * This keeps components thin and business logic centralised.
 */
@Injectable({ providedIn: 'root' })
export class BlogFacade {

  /** In-memory post cache. Null = not yet fetched. */
  private cachedPosts: IBlogPost[] | null = null;

  constructor(
    private readonly postRepo: PostRepository,
    private readonly mapper: PostMapper,
    private readonly storage: StorageService,
    private readonly imageCompression: ImageCompressionService
  ) {}

  // ─── Post Queries ─────────────────────────────────────────────

  /**
   * Returns all posts, using cache unless `forceRefresh` is true.
   */
  async getPosts(forceRefresh = false): Promise<IBlogPost[]> {
    if (this.cachedPosts && !forceRefresh) {
      return this.cachedPosts;
    }

    try {
      const docs = await this.postRepo.findAll();
      this.cachedPosts = this.mapper.mapToPosts(docs);
      return this.cachedPosts;
    } catch (error) {
      console.error('Error fetching posts:', error);
      return [];
    }
  }

  /**
   * Returns a single post by its URL slug.
   */
  async getPostBySlug(slug: string): Promise<IBlogPost | null> {
    try {
      const doc = await this.postRepo.findBySlug(slug);
      return doc ? this.mapper.mapToPost(doc) : null;
    } catch (error) {
      console.error('Error fetching post by slug:', error);
      return null;
    }
  }

  /**
   * Returns a single post by its Appwrite document ID.
   */
  async getPostById(id: string): Promise<IBlogPost | null> {
    try {
      const doc = await this.postRepo.findById(id);
      return doc ? this.mapper.mapToPost(doc) : null;
    } catch (error) {
      console.error('Error fetching post by id:', error);
      return null;
    }
  }

  // ─── Post Mutations ───────────────────────────────────────────

  /**
   * Creates a new post and invalidates the cache.
   */
  async createPost(payload: ICreatePostPayload): Promise<void> {
    await this.postRepo.create(payload);
    this.invalidateCache();
  }

  /**
   * Updates an existing post and invalidates the cache.
   */
  async updatePost(id: string, payload: IUpdatePostPayload): Promise<void> {
    await this.postRepo.update(id, payload);
    this.invalidateCache();
  }

  /**
   * Deletes a post, cleans up its associated cover image (if any),
   * and invalidates the cache.
   */
  async deletePost(id: string): Promise<void> {
    const post = await this.getPostById(id);

    await this.postRepo.delete(id);

    // Best-effort cleanup of the cover image from storage
    if (post?.coverImage) {
      const fileId = this.storage.extractFileId(post.coverImage);
      if (fileId) {
        try {
          await this.storage.delete(fileId);
        } catch (e) {
          console.error('Could not delete associated cover image:', e);
        }
      }
    }

    this.invalidateCache();
  }

  // ─── Image Upload ─────────────────────────────────────────────

  /**
   * Compresses and uploads an image, returning its public URL.
   *
   * @param file             The raw image File from the user.
   * @param compressionOpts  Optional overrides for compression settings.
   * @returns                The public URL of the uploaded file.
   */
  async uploadImage(
    file: File,
    compressionOpts?: ICompressionOptions
  ): Promise<string> {
    // 1. Compress
    const compressed = await this.imageCompression.compress(file, compressionOpts);

    if (compressed.wasCompressed) {
      const pct = (
        (1 - compressed.compressedSize / compressed.originalSize) *
        100
      ).toFixed(0);
      console.log(
        `Image compressed: ${this.formatBytes(compressed.originalSize)} → ` +
          `${this.formatBytes(compressed.compressedSize)} (${pct}% smaller)`
      );
    }

    // 2. Upload
    const result = await this.storage.upload(compressed.file);
    return result.publicUrl;
  }

  /**
   * Uploads an audio file without compression, returning its public URL.
   *
   * @param file             The raw audio File from the user.
   * @returns                The public URL of the uploaded file.
   */
  async uploadAudio(file: File): Promise<string> {
    const result = await this.storage.upload(file);
    return result.publicUrl;
  }

  // ─── Private Helpers ──────────────────────────────────────────

  /** Resets the in-memory post cache. */
  private invalidateCache(): void {
    this.cachedPosts = null;
  }

  /** Formats bytes into a human-readable string. */
  private formatBytes(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }
}
