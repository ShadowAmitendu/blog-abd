import { Injectable } from '@angular/core';
import { Client, Account, Databases, Storage, Avatars } from 'appwrite';
import { environment } from '../../../environments/environment';

/**
 * Singleton gateway to the Appwrite backend SDK.
 *
 * Initialises the Appwrite {@link Client} with endpoint and project ID
 * from the environment configuration, then exposes ready-to-use
 * service instances for Account, Databases, Storage, and Avatars.
 *
 * All other services that need Appwrite should inject this class
 * rather than creating their own `Client`.
 */
@Injectable({
  providedIn: 'root'
})
export class AppwriteService {
  /** Configured Appwrite HTTP client. */
  client = new Client();

  /** User account & session management. */
  account: Account;

  /** Document database CRUD. */
  databases: Databases;

  /** File upload & download. */
  storage: Storage;

  /** Server-side avatar/initials generation. */
  avatars: Avatars;

  constructor() {
    this.client
      .setEndpoint(environment.appwriteEndpoint)
      .setProject(environment.appwriteProjectId);

    this.account = new Account(this.client);
    this.databases = new Databases(this.client);
    this.storage = new Storage(this.client);
    this.avatars = new Avatars(this.client);
  }
}
