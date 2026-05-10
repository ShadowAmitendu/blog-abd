/**
 * Barrel export for all core model interfaces.
 * Import from `@core/models` instead of individual files.
 */
export type { IBlogPost, ICreatePostPayload, IUpdatePostPayload } from './blog-post.interface';
export type { ISiteConfig } from './site-config.interface';
export type { ICompressionOptions, ICompressionResult } from './image-compression.interface';
export type { IFileUploadResult } from './storage.interface';
export type { IEnvironment } from './environment.interface';
