import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Query } from 'appwrite';
import { StorageService } from '../../../core/services/storage.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-media-library',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './media-library.html',
  styleUrls: ['./media-library.css'],
})
/**
 * Reusable Central Media Library Manager.
 * Exposes paginated viewing of files, drag-and-drop file upload,
 * URL copying, and file decommissioning.
 */
export class MediaLibrary implements OnInit {
  files = signal<any[]>([]);
  isLoading = signal(true);
  isUploading = signal(false);
  copiedFileId = signal<string | null>(null);
  
  // Deletion state
  isDeleteModalOpen = signal(false);
  fileToDelete = signal<any | null>(null);
  isDeleting = signal(false);
  errorMessage = signal('');

  private storage = inject(StorageService);
  private toast = inject(ToastService);

  async ngOnInit() {
    await this.loadFiles();
  }

  async loadFiles() {
    this.isLoading.set(true);
    this.errorMessage.set('');
    try {
      // Order files by creation time descending (newest first)
      const result = await this.storage.listFiles([Query.orderDesc('$createdAt'), Query.limit(40)]);
      this.files.set(result.files || []);
    } catch (e: any) {
      console.error(e);
      this.errorMessage.set(e.message || 'Failed to sync with storage gallery.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async onFileSelected(event: any) {
    const file = event.target.files?.[0];
    if (!file) return;

    this.isUploading.set(true);
    try {
      await this.storage.upload(file);
      this.toast.success('Asset uploaded successfully');
      await this.loadFiles();
    } catch (e: any) {
      console.error(e);
      this.toast.error(e.message || 'Upload failed');
    } finally {
      this.isUploading.set(false);
    }
  }

  async onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
  }

  async onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();

    const file = event.dataTransfer?.files?.[0];
    if (!file) return;

    this.isUploading.set(true);
    try {
      await this.storage.upload(file);
      this.toast.success('Asset uploaded successfully');
      await this.loadFiles();
    } catch (e: any) {
      console.error(e);
      this.toast.error(e.message || 'Upload failed');
    } finally {
      this.isUploading.set(false);
    }
  }

  getPublicUrl(fileId: string): string {
    return this.storage.buildPublicUrl(fileId);
  }

  copyUrl(file: any) {
    const url = this.getPublicUrl(file.$id);
    navigator.clipboard.writeText(url).then(() => {
      this.copiedFileId.set(file.$id);
      this.toast.success('Asset URL copied to clipboard');
      setTimeout(() => this.copiedFileId.set(null), 2000);
    });
  }

  openDeleteModal(file: any) {
    this.fileToDelete.set(file);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal() {
    this.isDeleteModalOpen.set(false);
    this.fileToDelete.set(null);
  }

  async confirmDelete() {
    const file = this.fileToDelete();
    if (!file) return;

    this.isDeleting.set(true);
    try {
      await this.storage.delete(file.$id);
      this.toast.success('Asset deleted successfully');
      this.closeDeleteModal();
      await this.loadFiles();
    } catch (e: any) {
      console.error(e);
      this.toast.error(e.message || 'Failed to delete asset');
    } finally {
      this.isDeleting.set(false);
    }
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
  }

  isImage(mimeType: string): boolean {
    return (mimeType || '').startsWith('image/');
  }
}
