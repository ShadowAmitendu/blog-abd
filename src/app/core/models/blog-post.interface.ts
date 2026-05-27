/**
 * View-model interface for a blog post as consumed by components.
 * This is the canonical shape after mapping from the raw Appwrite document.
 */
export interface IBlogPost {
  readonly $id?: string;
  readonly slug: string;
  readonly title: string;
  readonly date: string;
  readonly tag: string;
  readonly tagClass: string;
  readonly excerpt: string;
  readonly body: string[];
  readonly readTime?: string;
  readonly authorName?: string;
  readonly authorAvatar?: string;
  readonly authorTagline?: string;
  readonly coverImage?: string;
  readonly titleFont?: string;
  readonly isPublished?: boolean;
  readonly status?: 'draft' | 'published' | 'scheduled';
  readonly rawDate?: string;
}

/**
 * Payload for creating a new blog post.
 * Separates the "write" shape from the "read" shape — callers
 * only provide what's needed, and the service fills in defaults.
 */
export interface ICreatePostPayload {
  readonly slug: string;
  readonly title: string;
  readonly tag: string;
  readonly tagClass: string;
  readonly excerpt: string;
  readonly body: string[];
  readonly authorName: string;
  readonly coverImage?: string;
  readonly titleFont?: string;
  readonly isPublished: boolean;
  readonly date?: string;
}

/**
 * Payload for updating an existing blog post.
 * All fields are optional — only the changed fields need to be sent.
 */
export type IUpdatePostPayload = Partial<ICreatePostPayload>;
