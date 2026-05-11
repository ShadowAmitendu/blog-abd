import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { Home } from './pages/home/home';

/**
 * Application route table.
 *
 * - **Public routes:** Home, Blog listing, individual Blog Post, About.
 * - **Auth routes:** Login portal (hidden URL), Dashboard, Post Editor.
 * - **Guest Author routes:** Author portal login, Guest Dashboard.
 * - **Guarded routes:** Dashboard and Post Editor require authentication
 *   via {@link authGuard}.
 * - **Wildcard:** Unmatched URLs render the 404 page.
 */
export const routes: Routes = [
  { path: '', component: Home, pathMatch: 'full', title: 'Home' },
  {
    path: 'about',
    loadComponent: () => import('./pages/about/about').then((m) => m.About),
    title: 'About',
  },
  {
    path: 'terms',
    loadComponent: () => import('./pages/terms/terms').then((m) => m.Terms),
    title: 'Terms and Conditions',
  },
  {
    path: 'privacy',
    loadComponent: () => import('./pages/privacy/privacy').then((m) => m.Privacy),
    title: 'Privacy Policy',
  },
  {
    path: 'blog',
    loadComponent: () => import('./pages/blog/blog').then((m) => m.Blog),
    pathMatch: 'full',
    title: 'Blog',
  },
  {
    path: 'blog/:slug',
    loadComponent: () => import('./pages/blog-post/blog-post').then((m) => m.BlogPostPage),
  },
  {
    path: 'gatekeeper-access-798x',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
    title: 'Portal',
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
    title: 'Dashboard',
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/post/new',
    loadComponent: () => import('./pages/post-editor/post-editor').then((m) => m.PostEditor),
    title: 'New Post',
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/post/:id',
    loadComponent: () => import('./pages/post-editor/post-editor').then((m) => m.PostEditor),
    title: 'Edit Post',
    canActivate: [authGuard],
  },
  {
    path: 'author/register',
    loadComponent: () =>
      import('./pages/guest-author-register/guest-author-register').then(
        (m) => m.GuestAuthorRegister,
      ),
    title: 'Author Registration',
  },
  {
    path: 'author/verify',
    loadComponent: () => import('./pages/verify-email/verify-email').then((m) => m.VerifyEmail),
    title: 'Email Verification',
  },
  {
    path: 'author/login',
    loadComponent: () =>
      import('./pages/guest-author-login/guest-author-login').then((m) => m.GuestAuthorLogin),
    title: 'Author Portal',
  },
  {
    path: 'guest-dashboard',
    loadComponent: () =>
      import('./pages/guest-dashboard/guest-dashboard').then((m) => m.GuestDashboard),
    title: 'Author Dashboard',
    canActivate: [authGuard],
  },
  {
    path: 'guest-dashboard/post/new',
    loadComponent: () => import('./pages/post-editor/post-editor').then((m) => m.PostEditor),
    title: 'New Post',
    canActivate: [authGuard],
  },
  {
    path: 'guest-dashboard/post/:id',
    loadComponent: () => import('./pages/post-editor/post-editor').then((m) => m.PostEditor),
    title: 'Edit Post',
    canActivate: [authGuard],
  },
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
    title: 'Page Not Found',
  },
];
