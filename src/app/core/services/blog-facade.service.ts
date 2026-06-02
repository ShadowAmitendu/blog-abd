import { Injectable } from '@angular/core';
import { PostRepository } from './post-repository.service';
import { PostMapper } from './post-mapper.service';
import { StorageService } from './storage.service';
import { ImageCompressionService } from './image-compression.service';
import { CacheService } from './cache.service';
import { AuthorFacade } from './author-facade.service';
import { IBlogPost, ICreatePostPayload, IUpdatePostPayload } from '../models/blog-post.interface';
import { ICompressionOptions } from '../models/image-compression.interface';
import { ToastService } from './toast.service';

/** Cache key constants — single source of truth for key naming. */
const CACHE_KEYS = {
  ALL_POSTS: 'posts_all',
  POST_SLUG: (slug: string) => `post_slug_${slug}`,
  POST_ID: (id: string) => `post_id_${id}`,
} as const;

/** Cache TTL: 1 hour for posts list, 2 hours for individual posts. */
const TTL = {
  POSTS_LIST: 60 * 60 * 1000, // 1 hour
  SINGLE_POST: 2 * 60 * 60 * 1000, // 2 hours
} as const;

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/**
 * High-level facade for all blog-related operations.
 *
 * Orchestrates:
 *  - `PostRepository`          — raw CRUD against Appwrite DB
 *  - `PostMapper`              — document → view-model transformation
 *  - `StorageService`          — file upload / delete
 *  - `ImageCompressionService` — client-side image optimisation
 *  - `CacheService`            — localStorage-backed persistent cache
 *
 * ### Caching Strategy: Stale-While-Revalidate
 *
 * 1. **On read** — if a valid cache entry exists, return it immediately.
 *    A background network fetch then updates the cache silently so the
 *    *next* read gets fresh data.
 * 2. **On mutation** — all caches are invalidated so the next read hits
 *    the network.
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
    private readonly imageCompression: ImageCompressionService,
    private readonly cache: CacheService,
    private readonly authorFacade: AuthorFacade,
    private readonly toast: ToastService,
  ) {}

  // ─── Post Queries ─────────────────────────────────────────────

  /**
   * Returns all posts, using a multi-tier cache strategy:
   *
   * 1. In-memory cache (fastest, lost on reload)
   * 2. localStorage cache (fast, survives reload)
   * 3. Network fetch (slowest, always fresh)
   *
   * After serving from any cache tier, a background refresh
   * updates both caches for the next caller.
   */
  async getPosts(forceRefresh = false, includeDraftsAndScheduled = false): Promise<IBlogPost[]> {
    let posts: IBlogPost[] = [];

    // ── Tier 1: In-memory ──
    if (this.cachedPosts && !forceRefresh) {
      this.backgroundRefreshPosts();
      posts = this.cachedPosts;
    } else {
      // ── Tier 2: localStorage ──
      const stored = !forceRefresh ? this.cache.get<IBlogPost[]>(CACHE_KEYS.ALL_POSTS, TTL.POSTS_LIST) : null;
      if (stored) {
        this.cachedPosts = stored;
        this.backgroundRefreshPosts();
        posts = stored;
      } else {
        // ── Tier 3: Network ──
        posts = await this.fetchAndCachePosts();
      }
    }

    if (!includeDraftsAndScheduled) {
      // Public users should only see published posts that are not scheduled in the future
      posts = posts.filter((post) => post.status === 'published');
    }

    return posts;
  }

  /**
   * Returns a single post by its URL slug.
   * Uses localStorage cache with stale-while-revalidate.
   */
  async getPostBySlug(slug: string): Promise<IBlogPost | null> {
    // Try localStorage cache first
    const cacheKey = CACHE_KEYS.POST_SLUG(slug);
    const stored = this.cache.get<IBlogPost>(cacheKey, TTL.SINGLE_POST);
    if (stored) {
      this.backgroundRefreshPost(slug, 'slug');
      return stored;
    }

    try {
      const doc = await this.postRepo.findBySlug(slug);
      const authors = await this.authorFacade.getAuthors();
      const post = doc ? this.mapper.mapToPost(doc, authors) : null;
      if (post) {
        this.cache.set(cacheKey, post);
      }
      return post;
    } catch (error) {
      return null;
    }
  }

  /**
   * Returns a single post by its Appwrite document ID.
   * Uses localStorage cache with stale-while-revalidate.
   */
  async getPostById(id: string): Promise<IBlogPost | null> {
    // Try localStorage cache first
    const cacheKey = CACHE_KEYS.POST_ID(id);
    const stored = this.cache.get<IBlogPost>(cacheKey, TTL.SINGLE_POST);
    if (stored) {
      this.backgroundRefreshPost(id, 'id');
      return stored;
    }

    try {
      const doc = await this.postRepo.findById(id);
      const authors = await this.authorFacade.getAuthors();
      const post = doc ? this.mapper.mapToPost(doc, authors) : null;
      if (post) {
        this.cache.set(cacheKey, post);
      }
      return post;
    } catch (error) {
      return null;
    }
  }

  // ─── Post Mutations ───────────────────────────────────────────

  /**
   * Creates a new post and invalidates all caches.
   */
  async createPost(payload: ICreatePostPayload): Promise<void> {
    try {
      await this.postRepo.create(payload);
      this.invalidateCache();
      this.toast.success('Post created successfully');
    } catch (error: any) {
      this.toast.error(error.message || 'Failed to create post');
    }
  }

  /**
   * Updates an existing post and invalidates all caches.
   */
  async updatePost(id: string, payload: IUpdatePostPayload): Promise<void> {
    try {
      await this.postRepo.update(id, payload);
      this.invalidateCache();
      this.toast.success('Post updated successfully');
    } catch (error: any) {
      this.toast.error(error.message || 'Failed to update post');
    }
  }

  /**
   * Deletes a post, cleans up its associated cover image (if any),
   * and invalidates all caches.
   */
  async deletePost(id: string): Promise<void> {
    try {
      const post = await this.getPostById(id);

      await this.postRepo.delete(id);

      // Best-effort cleanup of the cover image from storage
      if (post?.coverImage) {
        const fileId = this.storage.extractFileId(post.coverImage);
        if (fileId) {
          try {
            await this.storage.delete(fileId);
          } catch (e) {
            // Best effort
          }
        }
      }

      this.invalidateCache();
      this.toast.success('Post deleted successfully');
    } catch (error: any) {
      this.toast.error(error.message || 'Failed to delete post');
    }
  }

  // ─── Image Upload ─────────────────────────────────────────────

  /**
   * Compresses and uploads an image, returning its public URL.
   *
   * @param file             The raw image File from the user.
   * @param compressionOpts  Optional overrides for compression settings.
   * @returns                The public URL of the uploaded file.
   */
  async uploadImage(file: File, compressionOpts?: ICompressionOptions): Promise<string> {
    this.validateImageUpload(file);

    // 1. Compress
    const compressed = await this.imageCompression.compress(file, compressionOpts);

    // 2. Upload
    const result = await this.storage.upload(compressed.file);
    return result.publicUrl;
  }

  // ─── Media Central List ────────────────────────────────────────

  /**
   * Lists files in the Appwrite storage bucket.
   */
  async listFiles(queries?: string[]): Promise<any> {
    return await this.storage.listFiles(queries);
  }

  // ─── Private Helpers ──────────────────────────────────────────

  /**
   * Fetches all posts from the network and populates both cache tiers.
   */
  private async fetchAndCachePosts(): Promise<IBlogPost[]> {
    try {
      const docs = await this.postRepo.findAll();
      const authors = await this.authorFacade.getAuthors();
      const posts = this.mapper.mapToPosts(docs, authors);

      // Populate both tiers
      this.cachedPosts = posts;
      this.cache.set(CACHE_KEYS.ALL_POSTS, posts);

      return posts;
    } catch (error) {
      return [];
    }
  }

  /**
   * Silently refreshes the posts list in the background.
   * Does not block the caller — failures are swallowed.
   */
  private backgroundRefreshPosts(): void {
    this.fetchAndCachePosts().catch(() => {});
  }

  /**
   * Silently refreshes a single post in the background.
   */
  private backgroundRefreshPost(key: string, type: 'slug' | 'id'): void {
    const task = type === 'slug' ? this.postRepo.findBySlug(key) : this.postRepo.findById(key);

    task
      .then(async (doc) => {
        if (doc) {
          const authors = await this.authorFacade.getAuthors();
          const post = this.mapper.mapToPost(doc, authors);
          const cacheKey = type === 'slug' ? CACHE_KEYS.POST_SLUG(key) : CACHE_KEYS.POST_ID(key);
          this.cache.set(cacheKey, post);
        }
      })
      .catch(() => {});
  }

  /**
   * Resets both in-memory and localStorage caches.
   * Called after every mutation to ensure consistency.
   */
  private invalidateCache(): void {
    this.cachedPosts = null;
    this.cache.remove(CACHE_KEYS.ALL_POSTS);
    // Note: Individual post caches are not explicitly cleared here
    // because mutations already trigger a full posts refresh.
    // They'll naturally expire via TTL or be overwritten on next access.
  }

  /** Formats bytes into a human-readable string. */
  private formatBytes(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  private validateImageUpload(file: File): void {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      throw new Error('Only JPEG, PNG, WebP, or GIF images can be uploaded.');
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error(`Image must be smaller than ${this.formatBytes(MAX_UPLOAD_BYTES)}.`);
    }
  }
}
