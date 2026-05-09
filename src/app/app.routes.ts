import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { About } from './pages/about/about';
import { Blog } from './pages/blog/blog';
import { BlogPostPage } from './pages/blog-post/blog-post';
import { NotFound } from './pages/not-found/not-found';
import { Login } from './pages/login/login';
import { Dashboard } from './pages/dashboard/dashboard';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', component: Home, pathMatch: 'full', title: 'Home' },
  { path: 'about', component: About, title: 'About' },
  { path: 'blog', component: Blog, pathMatch: 'full', title: 'Blog' },
  { path: 'blog/:slug', component: BlogPostPage },
  { path: 'login', component: Login, title: 'Login' },
  { path: 'dashboard', component: Dashboard, title: 'Dashboard', canActivate: [authGuard] },
  { path: '**', component: NotFound, title: 'Page Not Found' },
];
