import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthorFacade } from '../../../../core/services/author-facade.service';
import { IAuthor, IUpdateAuthorPayload } from '../../../../core/models/author.interface';
import { Button } from '../../../../shared/components/button/button';
import { FormField } from '../../../../shared/components/form-field/form-field';

@Component({
  selector: 'app-manage-authors',
  imports: [CommonModule, ReactiveFormsModule, Button, FormField],
  templateUrl: './manage-authors.html',
})
export class ManageAuthors implements OnInit {
  authorsList = signal<IAuthor[]>([]);
  isAuthorsLoading = signal(true);
  authorToDelete = signal<IAuthor | null>(null);
  isDeleteAuthorModalOpen = signal(false);
  isAuthorModalOpen = signal(false);
  isAuthorSaving = signal(false);
  authorUpdateMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  registeredAccounts = signal<{ userId: string; name: string; email: string }[]>([]);
  private authorFacade = inject(AuthorFacade);
  private fb = inject(FormBuilder);
  authorForm = this.fb.group({
    id: [''],
    name: ['', Validators.required],
    avatar: [''],
    tagline: [''],
    isVerified: [false],
    canPost: [false],
    userId: ['', Validators.required],
  });

  async ngOnInit() {
    await Promise.all([this.loadAuthors(), this.loadRegisteredAccounts()]);
  }

  async loadRegisteredAccounts() {
    try {
      const accounts = await this.authorFacade.listRegisteredAccounts();
      this.registeredAccounts.set(accounts);
    } catch (error) {
      console.error('Failed to load registered accounts:', error);
    }
  }

  async loadAuthors() {
    this.isAuthorsLoading.set(true);
    try {
      const authors = await this.authorFacade.getAuthors(true);
      this.authorsList.set(authors);
    } catch (error) {
      console.error(error);
    } finally {
      this.isAuthorsLoading.set(false);
    }
  }

  openAuthorModal(author?: IAuthor) {
    this.authorUpdateMessage.set(null);
    if (author) {
      this.authorForm.patchValue({
        id: author.$id,
        name: author.name,
        avatar: author.avatar,
        tagline: author.tagline || '',
        isVerified: author.isVerified || false,
        canPost: author.canPost || false,
        userId: author.userId || '',
      });
    } else {
      this.authorForm.reset({ isVerified: false, canPost: false, userId: '' });
    }
    this.isAuthorModalOpen.set(true);
  }

  closeAuthorModal() {
    this.isAuthorModalOpen.set(false);
    this.authorForm.reset();
  }

  async onSaveAuthor() {
    if (this.authorForm.invalid) return;
    this.isAuthorSaving.set(true);
    this.authorUpdateMessage.set(null);
    try {
      const val = this.authorForm.value;
      if (val.id) {
        await this.authorFacade.updateAuthor(val.id, {
          name: val.name!,
          avatar: val.avatar || '',
          tagline: val.tagline || '',
          isVerified: val.isVerified || false,
          canPost: val.canPost || false,
          userId: val.userId || '',
        });
      } else {
        await this.authorFacade.createAuthor({
          name: val.name!,
          avatar: val.avatar || '',
          tagline: val.tagline || '',
          isVerified: val.isVerified || false,
          canPost: val.canPost || false,
          userId: val.userId || '',
        });
      }
      this.closeAuthorModal();
      await this.loadAuthors();
    } catch (e: any) {
      this.authorUpdateMessage.set({ type: 'error', text: e.message || 'Failed to save author' });
    } finally {
      this.isAuthorSaving.set(false);
    }
  }

  openDeleteAuthorModal(author: IAuthor) {
    this.authorToDelete.set(author);
    this.isDeleteAuthorModalOpen.set(true);
  }

  closeDeleteAuthorModal() {
    this.isDeleteAuthorModalOpen.set(false);
    this.authorToDelete.set(null);
  }

  async confirmDeleteAuthor() {
    const author = this.authorToDelete();
    if (!author || !author.$id) return;
    this.isAuthorSaving.set(true);
    try {
      await this.authorFacade.deleteAuthor(author.$id);
      this.closeDeleteAuthorModal();
      await this.loadAuthors();
    } catch (error) {
      console.error(error);
    } finally {
      this.isAuthorSaving.set(false);
    }
  }

  async onAuthorAvatarSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.isAuthorSaving.set(true);
      try {
        const url = await this.authorFacade.uploadAvatar(file);
        this.authorForm.patchValue({ avatar: url });
      } catch (e) {
        console.error(e);
        this.authorUpdateMessage.set({ type: 'error', text: 'Failed to upload avatar' });
      } finally {
        this.isAuthorSaving.set(false);
      }
    }
  }

  async updateAuthorFlags(author: IAuthor, updates: IUpdateAuthorPayload) {
    if (!author.$id) return;
    this.isAuthorSaving.set(true);
    this.authorUpdateMessage.set(null);
    try {
      await this.authorFacade.updateAuthor(author.$id, updates);
      await this.loadAuthors();
      this.authorUpdateMessage.set({ type: 'success', text: 'Author updated successfully.' });
    } catch (e: any) {
      this.authorUpdateMessage.set({
        type: 'error',
        text: e.message || 'Failed to update author.',
      });
    } finally {
      this.isAuthorSaving.set(false);
    }
  }

  onAccountSelected() {
    const userId = this.authorForm.get('userId')?.value;
    if (userId) {
      const account = this.registeredAccounts().find((a) => a.userId === userId);
      if (account && !this.authorForm.get('name')?.value) {
        this.authorForm.patchValue({ name: account.name });
      }
    }
  }
}
