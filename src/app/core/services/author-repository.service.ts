import { Injectable } from '@angular/core';
import { AppwriteService } from './appwrite.service';
import { Query, ID, Models } from 'appwrite';
import { environment } from '../../../environments/environment';
import { IAuthor, ICreateAuthorPayload, IUpdateAuthorPayload } from '../models/author.interface';

@Injectable({ providedIn: 'root' })
export class AuthorRepository {
  constructor(private readonly appwrite: AppwriteService) {}

  async findAll(): Promise<IAuthor[]> {
    const response = await this.appwrite.databases.listDocuments(
      environment.databaseId,
      environment.authorsCollectionId,
      [Query.limit(100)]
    );
    return response.documents.map(doc => ({
      $id: doc.$id,
      name: doc['name'],
      avatar: doc['avatar']
    }));
  }

  async create(payload: ICreateAuthorPayload): Promise<string> {
    const doc = await this.appwrite.databases.createDocument(
      environment.databaseId,
      environment.authorsCollectionId,
      ID.unique(),
      {
        name: payload.name,
        avatar: payload.avatar || ''
      }
    );
    return doc.$id;
  }

  async update(id: string, payload: IUpdateAuthorPayload): Promise<void> {
    const data: Record<string, any> = {};
    if (payload.name !== undefined) data['name'] = payload.name;
    if (payload.avatar !== undefined) data['avatar'] = payload.avatar;

    await this.appwrite.databases.updateDocument(
      environment.databaseId,
      environment.authorsCollectionId,
      id,
      data
    );
  }

  async delete(id: string): Promise<void> {
    await this.appwrite.databases.deleteDocument(
      environment.databaseId,
      environment.authorsCollectionId,
      id
    );
  }
}
