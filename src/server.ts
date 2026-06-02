import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import helmet from 'helmet';
import { join } from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

import { environment } from './environments/environment';

/** Escapes special XML characters to prevent injection. */
function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Simple in-memory rate limiter for the sitemap endpoint. */
const sitemapRateLimit = new Map<string, { count: number; resetAt: number }>();
const SITEMAP_RATE_WINDOW = 60_000; // 1 minute
const SITEMAP_RATE_MAX = 10; // max 10 requests per minute per IP

/**
 * Helmet: sets secure HTTP headers (X-Content-Type-Options, X-Frame-Options,
 * Strict-Transport-Security, X-XSS-Protection, etc.)
 *
 */
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'", 'https://giscus.app', "'unsafe-inline'"],
        'style-src': [
          "'self'",
          "'unsafe-inline'",
          'https://fonts.googleapis.com',
          'https://cdn.jsdelivr.net',
          'https://giscus.app',
        ],
        'font-src': ["'self'", 'https://fonts.gstatic.com', 'https://cdn.jsdelivr.net'],
        'img-src': [
          "'self'",
          'data:',
          'blob:',
          'https://sgp.cloud.appwrite.io',
          'https://images.unsplash.com',
          'https://*.unsplash.com',
        ],
        'connect-src': [
          "'self'",
          'https://sgp.cloud.appwrite.io',
          'https://abacus.jasoncameron.dev',
          'https://cdn.jsdelivr.net',
        ],
        'frame-src': [
          'https://giscus.app',
          'https://www.youtube.com',
          'https://youtube.com',
          'https://www.youtube-nocookie.com',
          'https://youtube-nocookie.com',
          'https://player.vimeo.com',
        ],
        'media-src': ["'self'", 'data:'],
        'object-src': ["'none'"],
        'base-uri': ["'self'"],
        'frame-ancestors': ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false, // Required for external images/fonts
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }),
);

/**
 * Example Express Rest API endpoints can be defined here.
 */
app.get('/sitemap.xml', async (req, res) => {
  // Rate limiting
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = sitemapRateLimit.get(clientIp);
  if (entry && now < entry.resetAt) {
    entry.count++;
    if (entry.count > SITEMAP_RATE_MAX) {
      res.status(429).send('Too many requests');
      return;
    }
  } else {
    sitemapRateLimit.set(clientIp, { count: 1, resetAt: now + SITEMAP_RATE_WINDOW });
  }

  try {
    const response = await fetch(
      `${environment.appwriteEndpoint}/databases/${environment.databaseId}/collections/${environment.postsCollectionId}/documents?project=${environment.appwriteProjectId}`
    );
    const data = await response.json();
    const documents = data.documents || [];
    
    // Generate XML
    const domain = `https://${escapeXml(req.get('host') || 'localhost')}`;
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
    
    // Add home page
    xml += `  <url>\n    <loc>${domain}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n`;
    xml += `  <url>\n    <loc>${domain}/blog</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>\n`;
    xml += `  <url>\n    <loc>${domain}/about</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;

    // Add blog posts
    for (const post of documents) {
      if (post.status && post.status !== 'published') continue;
      
      const slug = escapeXml(post.slug || '');
      const date = post.date || post.$updatedAt;
      
      xml += `  <url>\n`;
      xml += `    <loc>${domain}/blog/${slug}</loc>\n`;
      if (date) xml += `    <lastmod>${new Date(date).toISOString().split('T')[0]}</lastmod>\n`;
      xml += `    <changefreq>weekly</changefreq>\n`;
      xml += `    <priority>0.7</priority>\n`;
      xml += `  </url>\n`;
    }
    
    xml += `</urlset>`;
    
    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (error) {
    console.error('Sitemap generation error:', error);
    res.status(500).send('Error generating sitemap');
  }
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
