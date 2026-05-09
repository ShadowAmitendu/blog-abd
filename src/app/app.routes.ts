import { Routes } from '@angular/router';
import { About } from './about/about';
import { Blog } from '../blog/blog';
import { BlogPost } from '../blog/blog-post';

export const routes: Routes = [
  { path: 'about', component: About },
  { path: 'blog/:slug', component: BlogPost },
  { path: 'blog', component: Blog, pathMatch: 'full' },
];
