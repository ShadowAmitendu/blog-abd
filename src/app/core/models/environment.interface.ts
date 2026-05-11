/**
 * Strongly-typed contract for environment configuration.
 * Every environment file (dev, staging, prod) must satisfy this shape.
 */
export interface IEnvironment {
  readonly appwriteEndpoint: string;
  readonly appwriteProjectId: string;
  readonly appwriteProjectName: string;
  readonly siteName: string;
  readonly databaseId: string;
  readonly postsCollectionId: string;
  readonly authorsCollectionId: string;
  readonly accountsCollectionId: string;
  readonly bucketId: string;
  readonly userId: string;
  readonly socialLinks?: {
    platform: string;
    url: string;
    icon: string;
    ariaLabel: string;
  }[];
}
