import { Injectable } from '@angular/core';
import { AppwriteService } from './appwrite.service';
import { ID, Models, Query } from 'appwrite';
import { environment } from '../../../environments/environment';
import { ICreatePostPayload, IUpdatePostPayload } from '../models/blog-post.interface';

/**
 * Data-access layer for blog post documents in Appwrite.
 *
 * Performs raw CRUD operations against the Appwrite Databases SDK.
 * Returns raw `Models.Document` objects — the caller (BlogFacade)
 * is responsible for mapping them to view models.
 *
 * Single Responsibility: database read/write operations only.
 */
@Injectable({ providedIn: 'root' })
export class PostRepository {
  constructor(private readonly appwrite: AppwriteService) {}

  /**
   * Lists all posts ordered by date descending.
   */
  async findAll(): Promise<Models.Document[]> {
    const response = await this.appwrite.databases.listDocuments({
      databaseId: environment.databaseId,
      collectionId: environment.postsCollectionId,
      queries: [Query.orderDesc('date')],
    });
    return response.documents;
  }

  /**
   * Finds a single post by its URL slug.
   */
  async findBySlug(slug: string): Promise<Models.Document | null> {
    const response = await this.appwrite.databases.listDocuments({
      databaseId: environment.databaseId,
      collectionId: environment.postsCollectionId,
      queries: [Query.equal('slug', slug), Query.limit(1)],
    });
    return response.documents[0] ?? null;
  }

  /**
   * Finds a single post by its Appwrite document ID.
   */
  async findById(id: string): Promise<Models.Document | null> {
    try {
      return await this.appwrite.databases.getDocument({
        databaseId: environment.databaseId,
        collectionId: environment.postsCollectionId,
        documentId: id,
      });
    } catch {
      return null;
    }
  }

  /**
   * Creates a new post document and returns its ID.
   */
  async create(payload: ICreatePostPayload): Promise<string> {
    const doc = await this.appwrite.databases.createDocument({
      databaseId: environment.databaseId,
      collectionId: environment.postsCollectionId,
      documentId: ID.unique(),
      data: {
        slug: payload.slug,
        title: payload.title,
        tag: payload.tag,
        tagClass: payload.tagClass,
        excerpt: payload.excerpt,
        body: payload.body,
        authorName: payload.authorName,
        coverImage: payload.coverImage,
        titleFont: payload.titleFont || '',
        isPublished: payload.isPublished ?? true,
        date: new Date().toISOString(),
      },
    });
    return doc.$id;
  }

  /**
   * Updates an existing post document.
   */
  async update(id: string, payload: IUpdatePostPayload): Promise<void> {
    const data: Record<string, any> = {};

    // Only include fields that are actually provided
    if (payload.slug !== undefined) data['slug'] = payload.slug;
    if (payload.title !== undefined) data['title'] = payload.title;
    if (payload.tag !== undefined) data['tag'] = payload.tag;
    if (payload.tagClass !== undefined) data['tagClass'] = payload.tagClass;
    if (payload.excerpt !== undefined) data['excerpt'] = payload.excerpt;
    if (payload.body !== undefined) data['body'] = payload.body;
    if (payload.authorName !== undefined) data['authorName'] = payload.authorName;
    if (payload.coverImage !== undefined) data['coverImage'] = payload.coverImage;
    if (payload.titleFont !== undefined) data['titleFont'] = payload.titleFont;
    if (payload.isPublished !== undefined) data['isPublished'] = payload.isPublished;

    await this.appwrite.databases.updateDocument({
      databaseId: environment.databaseId,
      collectionId: environment.postsCollectionId,
      documentId: id,
      data: data,
    });
  }

  /**
   * Deletes a post document by its ID.
   */
  async delete(id: string): Promise<void> {
    await this.appwrite.databases.deleteDocument({
      databaseId: environment.databaseId,
      collectionId: environment.postsCollectionId,
      documentId: id,
    });
  }
}
