import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Page } from '../../shared/components/page/page';
import { BLOG_POSTS } from '../../core/data/blog.data';
import { BlogPost } from '../../core/models/blog.model';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-blog-post',
  imports: [CommonModule, RouterLink, Page],
  templateUrl: './blog-post.html',
  styleUrl: './blog-post.css',
})
export class BlogPostPage {
  post?: BlogPost;

  constructor(private route: ActivatedRoute, private titleService: Title) {
    const slug = this.route.snapshot.paramMap.get('slug');
    this.post = BLOG_POSTS.find((item) => item.slug === slug);

    // Dynamic title — matches the CustomTitleStrategy format
    const pageTitle = this.post ? this.post.title : 'Post Not Found';
    this.titleService.setTitle(`${pageTitle} :: ${environment.siteName}`);
  }
}
