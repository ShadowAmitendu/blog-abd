import { Injectable } from '@angular/core';
import { AppwriteService } from './appwrite.service';
import { ID, Query } from 'appwrite';
import { environment } from '../../../environments/environment';
import { IAuthor, ICreateAuthorPayload, IUpdateAuthorPayload } from '../models/author.interface';

@Injectable({ providedIn: 'root' })
export class AuthorRepository {
  constructor(private readonly appwrite: AppwriteService) {}

  async findAll(): Promise<IAuthor[]> {
    const response = await this.appwrite.databases.listDocuments({
      databaseId: environment.databaseId,
      collectionId: environment.authorsCollectionId,
      queries: [Query.limit(100)],
    });
    return response.documents.map((doc) => ({
      $id: doc.$id,
      name: doc['name'],
      avatar: doc['avatar'],
      tagline: doc['tagline'] || '',
      isVerified: doc['isVerified'] || false,
      canPost: doc['canPost'] || false,
      userId: doc['userId'] || '',
    }));
  }

  async create(payload: ICreateAuthorPayload): Promise<string> {
    const doc = await this.appwrite.databases.createDocument(
      environment.databaseId,
      environment.authorsCollectionId,
      payload.userId || ID.unique(),
      {
        name: payload.name,
        avatar: payload.avatar || '',
        tagline: payload.tagline || '',
        isVerified: payload.isVerified || false,
        canPost: payload.canPost || false,
        userId: payload.userId || '',
      },
    );
    return doc.$id;
  }

  async update(id: string, payload: IUpdateAuthorPayload): Promise<void> {
    const data: Record<string, any> = {};
    if (payload.name !== undefined) data['name'] = payload.name;
    if (payload.avatar !== undefined) data['avatar'] = payload.avatar;
    if (payload.tagline !== undefined) data['tagline'] = payload.tagline;
    if (payload.isVerified !== undefined) data['isVerified'] = payload.isVerified;
    if (payload.canPost !== undefined) data['canPost'] = payload.canPost;
    if (payload.userId !== undefined) data['userId'] = payload.userId;

    await this.appwrite.databases.updateDocument(
      environment.databaseId,
      environment.authorsCollectionId,
      id,
      data,
    );
  }

  async delete(id: string): Promise<void> {
    await this.appwrite.databases.deleteDocument(
      environment.databaseId,
      environment.authorsCollectionId,
      id,
    );
  }

  async listRegisteredAccounts(): Promise<{ userId: string; name: string; email: string }[]> {
    const response = await this.appwrite.databases.listDocuments({
      databaseId: environment.databaseId,
      collectionId: environment.accountsCollectionId,
      queries: [Query.limit(100)],
    });
    return response.documents.map((doc) => ({
      userId: doc['userId'],
      name: doc['name'],
      email: doc['email'],
    }));
  }

  async syncAccount(userId: string, name: string, email: string): Promise<void> {
    try {
      await this.appwrite.databases.createDocument(
        environment.databaseId,
        environment.accountsCollectionId,
        userId || ID.unique(),
        { userId, name, email },
      );
    } catch (e) {
      // Best effort sync
    }
  }
}
