import { Injectable } from '@angular/core';
import { IBlogPost } from '../models/blog-post.interface';
import { IAuthor } from '../models/author.interface';

/** Default fallback cover image when none is provided. */
const DEFAULT_COVER_IMAGE =
  'https://images.unsplash.com/photo-1550439062-609e1531270e?q=80&w=2000&auto=format&fit=crop';

/** Words per minute used to estimate read time. */
const WORDS_PER_MINUTE = 200;

/**
 * Responsible for transforming raw Appwrite documents into typed
 * `IBlogPost` view models. Owns date formatting, read-time calculation,
 * and default value assignment.
 *
 * Single Responsibility: mapping / data transformation only.
 */
@Injectable({ providedIn: 'root' })
export class PostMapper {
  /**
   * Maps a raw Appwrite document to an `IBlogPost` view model.
   */
  mapToPost(doc: Record<string, any>, authors: IAuthor[] = []): IBlogPost {
    const author = authors.find((a) => a.name === doc['authorName']);

    const isPublished = doc['isPublished'] ?? true;
    const rawDate = doc['date'];
    const dateObj = rawDate ? new Date(rawDate) : new Date();
    const isFuture = dateObj > new Date();

    let status: 'draft' | 'published' | 'scheduled' = 'draft';
    if (isPublished) {
      status = isFuture ? 'scheduled' : 'published';
    }

    return {
      $id: doc['$id'],
      slug: doc['slug'],
      title: doc['title'],
      date: this.formatDate(doc['date']),
      tag: doc['tag'],
      tagClass: doc['tagClass'],
      excerpt: doc['excerpt'],
      body: doc['body'] || [],
      authorName: doc['authorName'],
      authorTagline: author?.tagline || '',
      readTime: doc['readTime'] || this.calculateReadTime(doc['body']),
      authorAvatar: author ? author.avatar : '/images/amitendu.jpg',
      coverImage: doc['coverImage'] || DEFAULT_COVER_IMAGE,
      titleFont: doc['titleFont'] || '',
      isPublished,
      status,
      rawDate: doc['date'],
    };
  }

  /**
   * Maps an array of raw documents to an array of `IBlogPost` view models.
   */
  mapToPosts(docs: Record<string, any>[], authors: IAuthor[] = []): IBlogPost[] {
    return docs.map((doc) => this.mapToPost(doc, authors));
  }

  // ─── Private Helpers ──────────────────────────────────────────

  /**
   * Formats an ISO date string to a human-readable format
   * e.g. "May 09, 2026".
   */
  private formatDate(isoDate?: string): string {
    if (!isoDate) return 'Unknown Date';
    const d = new Date(isoDate);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
  }

  /**
   * Estimates read time from the HTML body content by stripping tags,
   * counting words, and dividing by the reading speed.
   */
  private calculateReadTime(body?: string[]): string {
    if (!body || body.length === 0) return '1 min read';

    const plainText = body.join(' ').replace(/<[^>]*>/g, '');
    const wordCount = plainText.split(/\s+/).filter((w) => w.length > 0).length;
    const minutes = Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
    return `${minutes} min read`;
  }
}
