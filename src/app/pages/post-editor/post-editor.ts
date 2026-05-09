import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BlogService } from '../../core/services/blog.service';
import { BlogPost } from '../../core/models/blog.model';
import { Button } from '../../shared/components/button/button';

@Component({
  selector: 'app-post-editor',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Button],
  templateUrl: './post-editor.html'
})
export class PostEditor implements OnInit {
  private fb = inject(FormBuilder);
  private blogService = inject(BlogService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  isEditing = false;
  postId: string | null = null;
  isLoading = signal(false);
  isSaving = signal(false);
  selectedFile: File | null = null;
  currentCoverImageUrl = signal<string>('');
  showSuccessModal = signal(false);
  errorMessage = signal('');

  postForm = this.fb.group({
    title: ['', Validators.required],
    slug: ['', Validators.required],
    tag: ['', Validators.required],
    tagClass: ['border-amber-400/40 text-amber-200 bg-amber-500/10', Validators.required],
    authorName: [this.auth.currentUser()?.name || 'Amitendu', Validators.required],
    excerpt: ['', Validators.required],
    body: ['', Validators.required],
  });

  async ngOnInit() {
    this.setupSlugAutoGeneration();

    this.postId = this.route.snapshot.paramMap.get('id');
    if (this.postId) {
      this.isEditing = true;
      this.isLoading.set(true);
      const post = await this.blogService.getPostById(this.postId);
      if (post) {
        this.postForm.patchValue({
          title: post.title,
          slug: post.slug,
          tag: post.tag,
          tagClass: post.tagClass,
          authorName: post.authorName,
          excerpt: post.excerpt,
          body: post.body.join('\n\n')
        });
        if (post.coverImage) {
          this.currentCoverImageUrl.set(post.coverImage);
        }
      }
      this.isLoading.set(false);
    }
  }

  slugify(text: string): string {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')           // Replace spaces with -
      .replace(/[^\w\-]+/g, '')       // Remove all non-word chars
      .replace(/\-\-+/g, '-');        // Replace multiple - with single -
  }

  setupSlugAutoGeneration() {
    this.postForm.get('title')?.valueChanges.subscribe(title => {
      const slugControl = this.postForm.get('slug');
      // Auto-generate slug only if it's a new post AND the user hasn't manually edited the slug yet
      if (!this.isEditing && title && !slugControl?.dirty) {
        slugControl?.patchValue(this.slugify(title), { emitEvent: false });
      }
    });
  }

  async compressImage(file: File): Promise<File> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(img.src);
        const canvas = document.createElement('canvas');
        
        let width = img.width;
        let height = img.height;
        const MAX_WIDTH = 1920;
        
        if (width > MAX_WIDTH) {
          height = Math.round(height * (MAX_WIDTH / width));
          width = MAX_WIDTH;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject('Failed to get canvas context');
        
        ctx.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob((blob) => {
          if (blob) {
            const newFileName = file.name.replace(/\.[^/.]+$/, "") + ".jpg";
            const jpgFile = new File([blob], newFileName, { type: 'image/jpeg' });
            resolve(jpgFile);
          } else {
            reject('Canvas toBlob failed');
          }
        }, 'image/jpeg', 0.85);
      };
      img.onerror = (error) => reject(error);
    });
  }

  async onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        try {
          // Compress and convert to JPEG for maximum compatibility
          this.selectedFile = await this.compressImage(file);
        } catch (e) {
          console.error("Failed to compress image", e);
          this.selectedFile = file; // Fallback to original if conversion fails
        }
      } else {
        this.selectedFile = file;
      }
    }
  }

  async onSave() {
    if (this.postForm.invalid) return;

    this.isSaving.set(true);
    try {
      let finalCoverImage = this.currentCoverImageUrl();

      if (this.selectedFile) {
        finalCoverImage = await this.blogService.uploadImage(this.selectedFile);
      }

      const formVal = this.postForm.value;
      const postData: Partial<BlogPost> = {
        title: formVal.title!,
        slug: formVal.slug!,
        tag: formVal.tag!,
        tagClass: formVal.tagClass!,
        authorName: formVal.authorName!,
        excerpt: formVal.excerpt!,
        body: formVal.body!.split('\n').filter(p => p.trim() !== ''),
        coverImage: finalCoverImage || undefined
      };

      if (this.isEditing && this.postId) {
        await this.blogService.updatePost(this.postId, postData);
      } else {
        await this.blogService.createPost(postData);
      }

      this.isSaving.set(false);
      this.showSuccessModal.set(true);
    } catch (error: any) {
      console.error(error);
      this.errorMessage.set(error.message || 'Something went wrong. Please try again.');
      this.isSaving.set(false);
    }
  }

  goToDashboard() {
    this.showSuccessModal.set(false);
    this.router.navigate(['/dashboard']);
  }
}
