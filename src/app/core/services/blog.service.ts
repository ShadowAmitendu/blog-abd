import { Injectable } from '@angular/core';
import { AppwriteService } from './appwrite.service';
import { Query, ID } from 'appwrite';
import { BlogPost } from '../models/blog.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class BlogService {
  private cachedPosts: BlogPost[] | null = null;

  constructor(private appwrite: AppwriteService) {}

  async getPosts(forceRefresh = false): Promise<BlogPost[]> {
    if (this.cachedPosts && !forceRefresh) {
      return this.cachedPosts;
    }

    try {
      const response = await this.appwrite.databases.listDocuments(
        environment.databaseId,
        environment.postsCollectionId,
        [
          Query.orderDesc('date')
        ]
      );

      this.cachedPosts = response.documents.map(doc => this.mapToBlogPost(doc));
      return this.cachedPosts;
    } catch (error) {
      console.error('Error fetching posts:', error);
      return [];
    }
  }

  async getPostBySlug(slug: string): Promise<BlogPost | null> {
    try {
      const response = await this.appwrite.databases.listDocuments(
        environment.databaseId,
        environment.postsCollectionId,
        [
          Query.equal('slug', slug),
          Query.limit(1)
        ]
      );

      if (response.documents.length === 0) return null;
      return this.mapToBlogPost(response.documents[0]);
    } catch (error) {
      console.error('Error fetching post:', error);
      return null;
    }
  }

  async getPostById(id: string): Promise<BlogPost | null> {
    try {
      const response = await this.appwrite.databases.getDocument(
        environment.databaseId,
        environment.postsCollectionId,
        id
      );
      return this.mapToBlogPost(response);
    } catch (error) {
      console.error('Error fetching post:', error);
      return null;
    }
  }

  async uploadImage(file: File): Promise<string> {
    try {
      const result = await this.appwrite.storage.createFile(
        environment.bucketId,
        ID.unique(),
        file
      );
      return `${environment.appwriteEndpoint}/storage/buckets/${environment.bucketId}/files/${result.$id}/view?project=${environment.appwriteProjectId}`;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  }

  async createPost(data: Partial<BlogPost>): Promise<void> {
    try {
      await this.appwrite.databases.createDocument(
        environment.databaseId,
        environment.postsCollectionId,
        ID.unique(),
        {
          slug: data.slug,
          title: data.title,
          tag: data.tag,
          tagClass: data.tagClass,
          excerpt: data.excerpt,
          body: data.body,
          authorName: data.authorName,
          coverImage: data.coverImage,
          titleFont: data.titleFont || '',
          date: new Date().toISOString()
        }
      );
      this.cachedPosts = null; // Invalidate cache
    } catch (error) {
      console.error('Error creating post:', error);
      throw error;
    }
  }

  async updatePost(id: string, data: Partial<BlogPost>): Promise<void> {
    try {
      await this.appwrite.databases.updateDocument(
        environment.databaseId,
        environment.postsCollectionId,
        id,
        {
          slug: data.slug,
          title: data.title,
          tag: data.tag,
          tagClass: data.tagClass,
          excerpt: data.excerpt,
          body: data.body,
          authorName: data.authorName,
          coverImage: data.coverImage,
          titleFont: data.titleFont || ''
        }
      );
      this.cachedPosts = null; // Invalidate cache
    } catch (error) {
      console.error('Error updating post:', error);
      throw error;
    }
  }

  async deletePost(id: string): Promise<void> {
    try {
      const post = await this.getPostById(id);

      await this.appwrite.databases.deleteDocument(
        environment.databaseId,
        environment.postsCollectionId,
        id
      );

      if (post && post.coverImage) {
        const match = post.coverImage.match(/\/files\/([a-zA-Z0-9]+)\/view/);
        if (match && match[1]) {
          try {
            await this.appwrite.storage.deleteFile(environment.bucketId, match[1]);
          } catch (e) {
            console.error('Could not delete associated cover image', e);
          }
        }
      }

      this.cachedPosts = null; // Invalidate cache
    } catch (error) {
      console.error('Error deleting post:', error);
      throw error;
    }
  }

  private mapToBlogPost(doc: any): BlogPost {
    // Format Appwrite datetime to something like 'May 09, 2026'
    let formattedDate = '';
    if (doc.date) {
      const d = new Date(doc.date);
      formattedDate = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    }

    // Auto-calculate read time from body content
    const bodyText = (doc.body || []).join(' ').replace(/<[^>]*>/g, ''); // strip HTML
    const wordCount = bodyText.split(/\s+/).filter((w: string) => w.length > 0).length;
    const minutes = Math.max(1, Math.ceil(wordCount / 200));
    const calculatedReadTime = `${minutes} min read`;

    return {
      $id: doc.$id,
      slug: doc.slug,
      title: doc.title,
      date: formattedDate || 'Unknown Date',
      tag: doc.tag,
      tagClass: doc.tagClass,
      excerpt: doc.excerpt,
      body: doc.body || [],
      authorName: doc.authorName,
      readTime: doc.readTime || calculatedReadTime,
      authorAvatar: '/images/amitendu.jpg',
      coverImage: doc.coverImage || 'https://images.unsplash.com/photo-1550439062-609e1531270e?q=80&w=2000&auto=format&fit=crop',
      titleFont: doc.titleFont || ''
    };
  }
}
