import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { ImageCompressionService } from '../../core/services/image-compression.service';
import { ICreatePostPayload } from '../../core/models/blog-post.interface';
import { IAuthor } from '../../core/models/author.interface';
import { AuthorFacade } from '../../core/services/author-facade.service';
import { Button } from '../../shared/components/button/button';
import { FormField } from '../../shared/components/form-field/form-field';
import { QuillModule } from 'ngx-quill';
import { marked } from 'marked';
import katex from 'katex';
import Quill from 'quill';
import { Page } from '../../shared/components/page/page';

// Make katex globally available for Quill formula module
(window as any).katex = katex;

@Component({
  selector: 'app-post-editor',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    Button,
    QuillModule,
    FormField,
    Page,
  ],
  templateUrl: './post-editor.html',
})
/**
 * WYSIWYG blog post editor (create & edit).
 *
 * Features:
 * - Rich text editing via Quill with full toolbar (fonts, colours,
 *   code blocks, formulas, images, video embeds).
 * - Automatic slug generation from the title (new posts only).
 * - Cover image upload with client-side compression.
 * - Custom title font selection with live Google Fonts preview.
 * - Tag colour picker with predefined palette.
 * - Legacy Markdown body auto-conversion to HTML on edit.
 *
 * Reused for both `/dashboard/post/new` and `/dashboard/post/:id`.
 * Determines create vs. update mode based on the presence of a
 * route parameter.
 */
export class PostEditor implements OnInit {
  isEditing = false;
  postId: string | null = null;
  isLoading = signal(false);
  isSaving = signal(false);
  selectedFile: File | null = null;
  currentCoverImageUrl = signal<string>('');
  previewImageUrl = signal<string | null>(null);
  showSuccessModal = signal(false);
  errorMessage = signal('');
  isAdmin = signal(true);
  guestCanPost = signal(true);
  isVerified = signal(true);
  showPreview = signal(false);
  tagColorOptions = [
    { label: 'Amber (Default)', value: 'border-amber-400/40 text-amber-200 bg-amber-500/10' },
    { label: 'Emerald (Green)', value: 'border-emerald-400/40 text-emerald-200 bg-emerald-500/10' },
    { label: 'Blue (Tech)', value: 'border-blue-400/40 text-blue-200 bg-blue-500/10' },
    { label: 'Rose (Red)', value: 'border-rose-400/40 text-rose-200 bg-rose-500/10' },
    { label: 'Violet (Purple)', value: 'border-violet-400/40 text-violet-200 bg-violet-500/10' },
    { label: 'Stone (Neutral)', value: 'border-stone-400/40 text-stone-200 bg-stone-500/10' },
  ];
  authorOptions: IAuthor[] = [];
  quillModules = {
    toolbar: [
      [{ font: [] }, { size: ['small', false, 'large', 'huge'] }],
      [{ header: [1, 2, 3, 4, 5, 6, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ color: [] }, { background: [] }],
      [{ script: 'sub' }, { script: 'super' }],
      [{ list: 'ordered' }, { list: 'bullet' }],
      [{ indent: '-1' }, { indent: '+1' }],
      [{ direction: 'rtl' }, { align: [] }],
      ['blockquote', 'code-block'],
      ['link', 'image', 'video', 'formula'],
      ['clean'],
    ],
  };
  titleFontOptions = [
    { label: 'Default (CMU Serif)', value: '', family: 'CMU Serif, serif' },
    { label: 'Playfair Display', value: 'Playfair Display', family: "'Playfair Display', serif" },
    { label: 'DM Serif Display', value: 'DM Serif Display', family: "'DM Serif Display', serif" },
    {
      label: 'Cormorant Garamond',
      value: 'Cormorant Garamond',
      family: "'Cormorant Garamond', serif",
    },
    { label: 'Lora', value: 'Lora', family: "'Lora', serif" },
    {
      label: 'Libre Baskerville',
      value: 'Libre Baskerville',
      family: "'Libre Baskerville', serif",
    },
    { label: 'Source Serif 4', value: 'Source Serif 4', family: "'Source Serif 4', serif" },
    { label: 'Crimson Text', value: 'Crimson Text', family: "'Crimson Text', serif" },
    { label: 'Space Grotesk', value: 'Space Grotesk', family: "'Space Grotesk', sans-serif" },
    { label: 'Outfit', value: 'Outfit', family: "'Outfit', sans-serif" },
    { label: 'Sora', value: 'Sora', family: "'Sora', sans-serif" },
    { label: 'Instrument Serif', value: 'Instrument Serif', family: "'Instrument Serif', serif" },
  ];
  private fb = inject(FormBuilder);
  private blogService = inject(BlogFacade);
  private imageCompression = inject(ImageCompressionService);
  private auth = inject(AuthService);
  formatDateForInput(d: Date): string {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  postForm = this.fb.group({
    title: ['', Validators.required],
    slug: ['', Validators.required],
    tag: ['', Validators.required],
    tagClass: ['border-amber-400/40 text-amber-200 bg-amber-500/10', Validators.required],
    titleFont: [''],
    authorName: [this.auth.currentUser()?.name || 'Amitendu', Validators.required],
    excerpt: ['', Validators.required],
    body: ['', Validators.required],
    isPublished: [true],
    date: [this.formatDateForInput(new Date()), Validators.required],
  });
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private authorFacade = inject(AuthorFacade);
  private quillInstance: Quill | null = null;

  async ngOnInit() {
    this.setupSlugAutoGeneration();
    // Force refresh authors to get latest permissions
    this.authorOptions = await this.authorFacade.getAuthors(true);

    // Determine if user is Admin or Guest Author based on route
    const currentUrl = this.router.url;
    if (currentUrl.includes('/guest-dashboard')) {
      this.isAdmin.set(false);
      const user = this.auth.currentUser();
      if (user) {
        this.postForm.patchValue({ authorName: user.name });
        const authorRecord = this.authorOptions.find((a) => a.userId === user.$id);
        this.guestCanPost.set(authorRecord?.canPost || false);
        this.isVerified.set(authorRecord?.isVerified || false);
      }
    }

    this.postId = this.route.snapshot.paramMap.get('id');
    if (this.postId) {
      this.isEditing = true;
      this.isLoading.set(true);
      const post = await this.blogService.getPostById(this.postId);
      if (post) {
        // Convert legacy markdown body to HTML for Quill
        const rawBody = post.body.join('');
        const isHtml = rawBody.trimStart().startsWith('<');
        const bodyHtml = isHtml ? rawBody : await marked.parse(rawBody);

        this.postForm.patchValue({
          title: post.title,
          slug: post.slug,
          tag: post.tag,
          tagClass: post.tagClass,
          titleFont: post.titleFont || '',
          authorName: post.authorName,
          excerpt: post.excerpt,
          body: bodyHtml,
          isPublished: post.isPublished ?? true,
          date: post.rawDate ? this.formatDateForInput(new Date(post.rawDate)) : this.formatDateForInput(new Date()),
        });
        if (post.coverImage) {
          this.currentCoverImageUrl.set(post.coverImage);
        }
        // Load the selected font for preview
        this.loadPreviewFont();
      }
      this.isLoading.set(false);
    }
  }

  getSelectedFontFamily(): string {
    const val = this.postForm.get('titleFont')?.value || '';
    const match = this.titleFontOptions.find((f) => f.value === val);
    return match ? match.family : 'CMU Serif, serif';
  }

  getSelectedAuthorAvatar(): string {
    if (!this.authorOptions.length) return '/images/guest.jpg';
    const authorName = this.postForm.get('authorName')?.value;
    const author = this.authorOptions.find((a) => a.name === authorName);
    return author ? author.avatar : this.authorOptions[0].avatar;
  }

  loadPreviewFont() {
    const fontName = this.postForm.get('titleFont')?.value;
    if (!fontName) return;
    // Check if already loaded
    const existingLink = document.querySelector(`link[data-font="${fontName}"]`);
    if (existingLink) return;
    // Load from Google Fonts
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${fontName.replace(/ /g, '+')}:wght@400;700&display=swap`;
    link.setAttribute('data-font', fontName);
    document.head.appendChild(link);
  }

  slugify(text: string): string {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-') // Replace spaces with -
      .replace(/[^\w\-]+/g, '') // Remove all non-word chars
      .replace(/\-\-+/g, '-'); // Replace multiple - with single -
  }

  setupSlugAutoGeneration() {
    this.postForm.get('title')?.valueChanges.subscribe((title) => {
      const slugControl = this.postForm.get('slug');
      // Auto-generate slug only if it's a new post AND the user hasn't manually edited the slug yet
      if (!this.isEditing && title && !slugControl?.dirty) {
        slugControl?.patchValue(this.slugify(title), { emitEvent: false });
      }
    });
  }

  /**
   * Called when the Quill editor instance is created.
   * Registers a custom image handler that compresses images to 40-60KB.
   */
  onEditorCreated(editor: Quill) {
    this.quillInstance = editor;

    const toolbar = editor.getModule('toolbar') as any;
    toolbar.addHandler('image', () => this.quillImageHandler());
  }

  async onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      this.previewImageUrl.set(URL.createObjectURL(file));
    }
  }

  clearSelectedFile() {
    this.selectedFile = null;
    if (this.previewImageUrl()) {
      URL.revokeObjectURL(this.previewImageUrl()!);
      this.previewImageUrl.set(null);
    }
    this.currentCoverImageUrl.set('');
  }

  async onSave() {
    if (this.postForm.invalid) return;
    if (!this.isAdmin() && !this.guestCanPost()) {
      this.errorMessage.set(
        'Posting access is currently disabled for your account. Please contact an admin.',
      );
      return;
    }

    this.isSaving.set(true);
    try {
      let finalCoverImage = this.currentCoverImageUrl();

      if (this.selectedFile) {
        const nameHint = this.postForm.get('title')?.value || undefined;
        finalCoverImage = await this.blogService.uploadImage(this.selectedFile, {
          filenameHint: nameHint,
          maxSizeKB: 500, // Banner image: max 500KB
        });
      }

      const formVal = this.postForm.value;
      const postData: ICreatePostPayload = {
        title: formVal.title!,
        slug: formVal.slug!,
        tag: formVal.tag!,
        tagClass: formVal.tagClass!,
        authorName: formVal.authorName!,
        excerpt: formVal.excerpt!,
        body: this.chunkBody(formVal.body!),
        coverImage: finalCoverImage || undefined,
        titleFont: formVal.titleFont || undefined,
        isPublished: formVal.isPublished ?? true,
        date: formVal.date ? new Date(formVal.date).toISOString() : new Date().toISOString(),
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
  openPreview() {
    this.showPreview.set(true);
  }

  closePreview() {
    this.showPreview.set(false);
  }
  goToDashboard() {
    this.showSuccessModal.set(false);
    if (this.isAdmin()) {
      this.router.navigate(['/dashboard']);
    } else {
      this.router.navigate(['/guest-dashboard']);
    }
  }

  /**
   * Custom Quill image handler:
   * Opens a file picker, compresses the selected image to 40-60KB,
   * and inserts the compressed base64 data URI into the editor.
   */
  private quillImageHandler() {
    const input = document.createElement('input');
    input.setAttribute('type', 'file');
    input.setAttribute('accept', 'image/*');
    input.click();

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file || !this.quillInstance) return;

      try {
        const compressedDataUrl = await this.compressToTargetRange(
          file,
          40, // minKB
          60, // maxKB
        );

        const range = this.quillInstance.getSelection(true);
        this.quillInstance.insertEmbed(range.index, 'image', compressedDataUrl);
        this.quillInstance.setSelection(range.index + 1, 0);
      } catch (err) {
        console.error('Body image compression failed:', err);
        this.errorMessage.set('Image compression failed. Please try a smaller image.');
      }
    };
  }

  /**
   * Compresses an image file to fit within a target KB range.
   *
   * Uses an iterative approach:
   * 1. Start at quality 0.8 and reduce quality by 0.05 per pass
   * 2. If quality drops below 0.2, start reducing dimensions by 15%
   * 3. Returns a base64 data URL of the compressed JPEG
   *
   * @param file   Raw image file
   * @param minKB  Minimum acceptable size (40KB)
   * @param maxKB  Maximum acceptable size (60KB)
   */
  private compressToTargetRange(file: File, minKB: number, maxKB: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject('Canvas context unavailable');
          return;
        }

        // Start with reasonable max dimensions for body images
        const MAX_DIM = 1200;
        let width = img.width;
        let height = img.height;

        if (width > MAX_DIM || height > MAX_DIM) {
          const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        const targetMax = maxKB * 1024;
        const targetMin = minKB * 1024;
        let quality = 0.8;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        let size = this.dataUrlToBytes(dataUrl);
        let attempts = 0;

        // Iteratively reduce until within range or max attempts
        while (size > targetMax && attempts < 15) {
          attempts++;

          if (quality > 0.2) {
            quality -= 0.05;
          } else {
            // Reduce canvas dimensions by 15%
            width = Math.round(width * 0.85);
            height = Math.round(height * 0.85);
            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(img, 0, 0, width, height);
          }

          dataUrl = canvas.toDataURL('image/jpeg', quality);
          size = this.dataUrlToBytes(dataUrl);
        }

        // If the file is naturally smaller than minKB, that's fine —
        // we only enforce the max. Don't upscale quality.
        const finalKB = (size / 1024).toFixed(1);
        console.log(
          `Body image compressed: ${(file.size / 1024).toFixed(1)}KB → ${finalKB}KB ` +
            `(quality: ${quality.toFixed(2)}, ${width}×${height})`,
        );

        resolve(dataUrl);
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject('Failed to load image');
      };
      img.src = url;
    });
  }

  /** Estimates the decoded byte size of a base64 data URL. */
  private dataUrlToBytes(dataUrl: string): number {
    const base64 = dataUrl.split(',')[1] || '';
    return Math.round((base64.length * 3) / 4);
  }

  /**
   * Splits a body string into chunks that fit Appwrite's
   * per-element string attribute limit (65 535 chars).
   */
  private chunkBody(body: string): string[] {
    const MAX_CHUNK = 65535;
    if (body.length <= MAX_CHUNK) return [body];

    const chunks: string[] = [];
    for (let i = 0; i < body.length; i += MAX_CHUNK) {
      chunks.push(body.slice(i, i + MAX_CHUNK));
    }
    return chunks;
  }
}
