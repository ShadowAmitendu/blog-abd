import { Routes } from '@angular/router';
import { About } from './about/about';
import { Home } from './home/home';
import { Blog } from '../blog/blog';
import { BlogPostPage } from '../blog/blog-post';
import { NotFound } from './not-found/not-found';

export const routes: Routes = [
  { path: '', component: Home, pathMatch: 'full', title: 'Home' },
  { path: 'about', component: About, title: 'About' },
  { path: 'blog/:slug', component: BlogPostPage },
  { path: 'blog', component: Blog, pathMatch: 'full', title: 'Blog' },
  { path: '**', component: NotFound, title: 'Page Not Found' },
];
