import { Injectable } from '@angular/core';
import { AuthorRepository } from './author-repository.service';
import { StorageService } from './storage.service';
import { ImageCompressionService } from './image-compression.service';
import { IAuthor, ICreateAuthorPayload, IUpdateAuthorPayload } from '../models/author.interface';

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
}
