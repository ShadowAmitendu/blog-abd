import { Injectable } from '@angular/core';
import { Client, Account, Databases, Storage, Avatars } from 'appwrite';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AppwriteService {
  client = new Client();
  account: Account;
  databases: Databases;
  storage: Storage;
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
