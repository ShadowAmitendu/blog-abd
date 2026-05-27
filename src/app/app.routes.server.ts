import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Dynamic parameterized routes — must be server-rendered (not prerendered)
  { path: 'blog/:slug', renderMode: RenderMode.Server },
  { path: 'dashboard/post/:id', renderMode: RenderMode.Server },
  { path: 'guest-dashboard/post/:id', renderMode: RenderMode.Server },

  // All other routes can be prerendered as static HTML at build time
  { path: '**', renderMode: RenderMode.Prerender },
];
