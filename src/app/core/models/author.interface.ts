export interface IAuthor {
  readonly $id?: string;
  readonly name: string;
  readonly avatar: string;
  readonly tagline?: string;
  readonly isVerified?: boolean;
  readonly canPost?: boolean;
  readonly userId?: string;
}

export type ICreateAuthorPayload = Omit<IAuthor, '$id'>;
export type IUpdateAuthorPayload = Partial<ICreateAuthorPayload>;
