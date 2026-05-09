import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { marked } from 'marked';
import { Page } from '../../shared/components/page/page';
import { BlogPost } from '../../core/models/blog.model';
import { BlogService } from '../../core/services/blog.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-blog-post',
  imports: [CommonModule, RouterLink, Page],
  templateUrl: './blog-post.html',
  styleUrl: './blog-post.css',
})
export class BlogPostPage implements OnInit {
  private route = inject(ActivatedRoute);
  private titleService = inject(Title);
  private blogService = inject(BlogService);
  private sanitizer = inject(DomSanitizer);

  post?: BlogPost;
  parsedBody: SafeHtml | null = null;
  isLoading = signal(true);

  async ngOnInit() {
    this.isLoading.set(true);
    const slug = this.route.snapshot.paramMap.get('slug');
    if (slug) {
      const fetchedPost = await this.blogService.getPostBySlug(slug);
      if (fetchedPost) {
        this.post = fetchedPost;
        this.titleService.setTitle(`${this.post.title} :: ${environment.siteName}`);
        
        // Parse the body as Markdown
        const rawMarkdown = this.post.body.join('\n\n');
        const htmlString = await marked.parse(rawMarkdown);
        this.parsedBody = this.sanitizer.bypassSecurityTrustHtml(htmlString);
      }
    }
    this.isLoading.set(false);
  }
}
