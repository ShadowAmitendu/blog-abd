import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { ICreatePostPayload } from '../../core/models/blog-post.interface';
import { Button } from '../../shared/components/button/button';
import { FormField } from '../../shared/components/form-field/form-field';
import { QuillModule } from 'ngx-quill';
import { marked } from 'marked';
import katex from 'katex';

// Make katex globally available for Quill formula module
(window as any).katex = katex;

@Component({
  selector: 'app-post-editor',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Button, QuillModule, FormField],
  templateUrl: './post-editor.html'
})
export class PostEditor implements OnInit {
  private fb = inject(FormBuilder);
  private blogService = inject(BlogFacade);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  isEditing = false;
  postId: string | null = null;
  isLoading = signal(false);
  isSaving = signal(false);
  selectedFile: File | null = null;
  selectedAudioFile: File | null = null;
  currentCoverImageUrl = signal<string>('');
  currentAudioUrl = signal<string>('');
  previewImageUrl = signal<string | null>(null);
  previewAudioUrl = signal<string | null>(null);
  showSuccessModal = signal(false);
  errorMessage = signal('');

  tagColorOptions = [
    { label: 'Amber (Default)', value: 'border-amber-400/40 text-amber-200 bg-amber-500/10' },
    { label: 'Emerald (Green)', value: 'border-emerald-400/40 text-emerald-200 bg-emerald-500/10' },
    { label: 'Blue (Tech)', value: 'border-blue-400/40 text-blue-200 bg-blue-500/10' },
    { label: 'Rose (Red)', value: 'border-rose-400/40 text-rose-200 bg-rose-500/10' },
    { label: 'Violet (Purple)', value: 'border-violet-400/40 text-violet-200 bg-violet-500/10' },
    { label: 'Stone (Neutral)', value: 'border-stone-400/40 text-stone-200 bg-stone-500/10' },
  ];

  quillModules = {
    toolbar: [
      [{ 'font': [] }, { 'size': ['small', false, 'large', 'huge'] }],
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'script': 'sub' }, { 'script': 'super' }],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'indent': '-1' }, { 'indent': '+1' }],
      [{ 'direction': 'rtl' }, { 'align': [] }],
      ['blockquote', 'code-block'],
      ['link', 'image', 'video', 'formula'],
      ['clean']
    ]
  };

  titleFontOptions = [
    { label: 'Default (CMU Serif)', value: '', family: 'CMU Serif, serif' },
    { label: 'Playfair Display', value: 'Playfair Display', family: "'Playfair Display', serif" },
    { label: 'DM Serif Display', value: 'DM Serif Display', family: "'DM Serif Display', serif" },
    { label: 'Cormorant Garamond', value: 'Cormorant Garamond', family: "'Cormorant Garamond', serif" },
    { label: 'Lora', value: 'Lora', family: "'Lora', serif" },
    { label: 'Libre Baskerville', value: 'Libre Baskerville', family: "'Libre Baskerville', serif" },
    { label: 'Source Serif 4', value: 'Source Serif 4', family: "'Source Serif 4', serif" },
    { label: 'Crimson Text', value: 'Crimson Text', family: "'Crimson Text', serif" },
    { label: 'Space Grotesk', value: 'Space Grotesk', family: "'Space Grotesk', sans-serif" },
    { label: 'Outfit', value: 'Outfit', family: "'Outfit', sans-serif" },
    { label: 'Sora', value: 'Sora', family: "'Sora', sans-serif" },
    { label: 'Instrument Serif', value: 'Instrument Serif', family: "'Instrument Serif', serif" },
  ];

  postForm = this.fb.group({
    title: ['', Validators.required],
    slug: ['', Validators.required],
    tag: ['', Validators.required],
    tagClass: ['border-amber-400/40 text-amber-200 bg-amber-500/10', Validators.required],
    titleFont: [''],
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
          // Convert legacy markdown body to HTML for Quill
          const rawBody = post.body.join('\n\n');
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
            body: bodyHtml
          });
        if (post.coverImage) {
          this.currentCoverImageUrl.set(post.coverImage);
        }
        if (post.audioUrl) {
          this.currentAudioUrl.set(post.audioUrl);
        }
        // Load the selected font for preview
        this.loadPreviewFont();
      }
      this.isLoading.set(false);
    }
  }

  getSelectedFontFamily(): string {
    const val = this.postForm.get('titleFont')?.value || '';
    const match = this.titleFontOptions.find(f => f.value === val);
    return match ? match.family : 'CMU Serif, serif';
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

  onAudioSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedAudioFile = file;
      this.previewAudioUrl.set(URL.createObjectURL(file));
    }
  }

  clearSelectedAudio() {
    this.selectedAudioFile = null;
    if (this.previewAudioUrl()) {
      URL.revokeObjectURL(this.previewAudioUrl()!);
      this.previewAudioUrl.set(null);
    }
    this.currentAudioUrl.set('');
  }

  async onSave() {
    if (this.postForm.invalid) return;

    this.isSaving.set(true);
    try {
      let finalCoverImage = this.currentCoverImageUrl();
      let finalAudioUrl = this.currentAudioUrl();

      if (this.selectedFile) {
        const nameHint = this.postForm.get('title')?.value || undefined;
        finalCoverImage = await this.blogService.uploadImage(this.selectedFile, { filenameHint: nameHint });
      }

      if (this.selectedAudioFile) {
        finalAudioUrl = await this.blogService.uploadAudio(this.selectedAudioFile);
      }

      const formVal = this.postForm.value;
      const postData: ICreatePostPayload = {
        title: formVal.title!,
        slug: formVal.slug!,
        tag: formVal.tag!,
        tagClass: formVal.tagClass!,
        authorName: formVal.authorName!,
        excerpt: formVal.excerpt!,
        body: [formVal.body!],
        coverImage: finalCoverImage || undefined,
        titleFont: formVal.titleFont || undefined,
        audioUrl: finalAudioUrl || undefined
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
