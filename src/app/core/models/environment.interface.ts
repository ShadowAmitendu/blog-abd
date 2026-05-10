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
  readonly bucketId: string;
  readonly userId: string;
}
