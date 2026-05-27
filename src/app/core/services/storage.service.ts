import { Injectable } from '@angular/core';
import { AppwriteService } from './appwrite.service';
import { ID } from 'appwrite';
import { environment } from '../../../environments/environment';
import { IFileUploadResult } from '../models/storage.interface';

/**
 * Abstraction over Appwrite Storage.
 *
 * Encapsulates file upload/delete operations and URL construction
 * so that business logic never needs to know about bucket IDs or
 * URL formats.
 *
 * Single Responsibility: remote file storage operations only.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  constructor(private readonly appwrite: AppwriteService) {}

  /**
   * Uploads a file to the configured storage bucket.
   *
   * @param file  The file to upload.
   * @returns     A result containing the file ID and its public URL.
   */
  async upload(file: File): Promise<IFileUploadResult> {
    const result = await this.appwrite.storage.createFile({
      bucketId: environment.bucketId,
      fileId: ID.unique(),
      file: file,
    });

    return {
      fileId: result.$id,
      publicUrl: this.buildPublicUrl(result.$id),
    };
  }

  /**
   * Deletes a file from the configured storage bucket.
   *
   * @param fileId  The Appwrite file ID to delete.
   */
  async delete(fileId: string): Promise<void> {
    await this.appwrite.storage.deleteFile({ bucketId: environment.bucketId, fileId: fileId });
  }

  /**
   * Extracts the Appwrite file ID from a public file URL.
   *
   * @returns The file ID, or `null` if the URL doesn't match the expected pattern.
   */
  extractFileId(url: string): string | null {
    const match = url.match(/\/files\/([a-zA-Z0-9]+)\/view/);
    return match?.[1] ?? null;
  }

  /**
   * Lists files in the configured storage bucket.
   */
  async listFiles(queries?: string[]): Promise<any> {
    return await this.appwrite.storage.listFiles({
      bucketId: environment.bucketId,
      queries: queries || [],
    });
  }

  // ─── Helpers ──────────────────────────────────────────

  /**
   * Constructs the public viewing URL for an uploaded file.
   */
  buildPublicUrl(fileId: string): string {
    return (
      `${environment.appwriteEndpoint}/storage/buckets/` +
      `${environment.bucketId}/files/${fileId}/view` +
      `?project=${environment.appwriteProjectId}`
    );
  }
}
