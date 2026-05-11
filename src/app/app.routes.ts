import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { About } from './pages/about/about';
import { Blog } from './pages/blog/blog';
import { BlogPostPage } from './pages/blog-post/blog-post';
import { NotFound } from './pages/not-found/not-found';
import { Login } from './pages/login/login';
import { GuestAuthorLogin } from './pages/guest-author-login/guest-author-login';
import { GuestAuthorRegister } from './pages/guest-author-register/guest-author-register';
import { GuestDashboard } from './pages/guest-dashboard/guest-dashboard';
import { Dashboard } from './pages/dashboard/dashboard';
import { PostEditor } from './pages/post-editor/post-editor';
import { authGuard } from './core/guards/auth.guard';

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
  { path: 'about', component: About, title: 'About' },
  { path: 'blog', component: Blog, pathMatch: 'full', title: 'Blog' },
  { path: 'blog/:slug', component: BlogPostPage },
  { path: 'gatekeeper-access-798x', component: Login, title: 'Portal' },
  { path: 'dashboard', component: Dashboard, title: 'Dashboard', canActivate: [authGuard] },
  {
    path: 'dashboard/post/new',
    component: PostEditor,
    title: 'New Post',
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/post/:id',
    component: PostEditor,
    title: 'Edit Post',
    canActivate: [authGuard],
  },
  { path: 'author/register', component: GuestAuthorRegister, title: 'Author Registration' },
  { path: 'author/login', component: GuestAuthorLogin, title: 'Author Portal' },
  { path: 'guest-dashboard', component: GuestDashboard, title: 'Author Dashboard' },
  { path: 'guest-dashboard/post/new', component: PostEditor, title: 'New Post' },
  { path: 'guest-dashboard/post/:id', component: PostEditor, title: 'Edit Post' },
  { path: '**', component: NotFound, title: 'Page Not Found' },
];
