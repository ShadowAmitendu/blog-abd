/**
 * Dynamic site configuration stored in Appwrite.
 * Controls hero section, about page, and author presentation.
 */
export interface ISiteConfig {
  readonly heroTitle: string;
  readonly heroSubtitle: string;
  readonly aboutText: string;
  readonly availableForWork: boolean;
  readonly authorAvatarUrl?: string;
  readonly authorTagline?: string;
  readonly contactEmail?: string;
  readonly contactNote?: string;
}
