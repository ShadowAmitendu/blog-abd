/**
 * Result of uploading a file to remote storage.
 */
export interface IFileUploadResult {
  /** Storage-assigned file ID. */
  readonly fileId: string;
  /** Public URL to view/download the file. */
  readonly publicUrl: string;
}
