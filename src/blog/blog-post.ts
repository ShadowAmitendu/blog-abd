import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Page } from '../app/reusable/page/page';
import { BLOG_POSTS, BlogPost as BlogPostData } from './blog.data';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-blog-post',
  imports: [CommonModule, RouterLink, Page],
  templateUrl: './blog-post.html',
  styleUrl: './blog-post.css',
})
export class BlogPostPage {
  post?: BlogPostData;

  constructor(private route: ActivatedRoute, private titleService: Title) {
    const slug = this.route.snapshot.paramMap.get('slug');
    this.post = BLOG_POSTS.find((item) => item.slug === slug);

    // Dynamic title — matches the CustomTitleStrategy format
    const pageTitle = this.post ? this.post.title : 'Post Not Found';
    this.titleService.setTitle(`${pageTitle} :: ${environment.siteName}`);
  }
}
