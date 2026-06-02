import { Injectable } from '@angular/core';
import { AuthorRepository } from './author-repository.service';
import { StorageService } from './storage.service';
import { ImageCompressionService } from './image-compression.service';
import { IAuthor, ICreateAuthorPayload, IUpdateAuthorPayload } from '../models/author.interface';

const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_AVATAR_UPLOAD_BYTES = 5 * 1024 * 1024;

@Injectable({ providedIn: 'root' })
export class AuthorFacade {
  private cachedAuthors: IAuthor[] | null = null;

  constructor(
    private readonly repo: AuthorRepository,
    private readonly storage: StorageService,
    private readonly imageCompression: ImageCompressionService,
  ) {}

  async getAuthors(forceRefresh = false): Promise<IAuthor[]> {
    if (this.cachedAuthors && !forceRefresh) {
      return this.cachedAuthors;
    }
    const authors = await this.repo.findAll();
    this.cachedAuthors = authors;
    return authors;
  }

  async getAuthorById(id: string): Promise<IAuthor | null> {
    const authors = await this.getAuthors();
    return authors.find((a) => a.$id === id) || null;
  }

  async createAuthor(payload: ICreateAuthorPayload): Promise<void> {
    await this.repo.create(payload);
    this.cachedAuthors = null; // Invalidate cache
  }

  async updateAuthor(id: string, payload: IUpdateAuthorPayload): Promise<void> {
    await this.repo.update(id, payload);
    this.cachedAuthors = null; // Invalidate cache
  }

  async deleteAuthor(id: string): Promise<void> {
    await this.repo.delete(id);
    this.cachedAuthors = null; // Invalidate cache
  }

  async uploadAvatar(file: File): Promise<string> {
    this.validateAvatarUpload(file);

    const compressed = await this.imageCompression.compress(file, {
      maxSizeKB: 30,
      maxWidth: 400,
      maxHeight: 400,
    });
    const result = await this.storage.upload(compressed.file);
    return result.publicUrl;
  }

  async listRegisteredAccounts(): Promise<{ userId: string; name: string; email: string }[]> {
    return this.repo.listRegisteredAccounts();
  }

  private validateAvatarUpload(file: File): void {
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      throw new Error('Only JPEG, PNG, WebP, or GIF images can be uploaded.');
    }

    if (file.size > MAX_AVATAR_UPLOAD_BYTES) {
      throw new Error('Avatar image must be smaller than 5 MB.');
    }
  }
}
