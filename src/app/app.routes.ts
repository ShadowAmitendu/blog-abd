import { Routes } from '@angular/router';
import { About } from './about/about';
import { Blog } from '../blog/blog';
import { BlogPostPage } from '../blog/blog-post';
import { NotFound } from './not-found/not-found';

export const routes: Routes = [
  { path: 'about', component: About, title: 'About' },
  { path: 'blog/:slug', component: BlogPostPage },
  { path: 'blog', component: Blog, pathMatch: 'full', title: 'Blog' },
  { path: '', redirectTo: 'blog', pathMatch: 'full' },
  { path: '**', component: NotFound, title: 'Page Not Found' },
];
