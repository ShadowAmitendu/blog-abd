import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { About } from './pages/about/about';
import { Blog } from './pages/blog/blog';
import { BlogPostPage } from './pages/blog-post/blog-post';
import { NotFound } from './pages/not-found/not-found';

export const routes: Routes = [
  { path: '', component: Home, pathMatch: 'full', title: 'Home' },
  { path: 'about', component: About, title: 'About' },
  { path: 'blog', component: Blog, pathMatch: 'full', title: 'Blog' },
  { path: 'blog/:slug', component: BlogPostPage },
  { path: '**', component: NotFound, title: 'Page Not Found' },
];
