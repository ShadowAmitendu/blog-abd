export interface IAuthor {
  readonly $id?: string;
  readonly name: string;
  readonly avatar: string;
}

export type ICreateAuthorPayload = Omit<IAuthor, '$id'>;
export type IUpdateAuthorPayload = Partial<ICreateAuthorPayload>;
