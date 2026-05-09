export type BlogPost = {
  $id?: string;
  slug: string;
  title: string;
  date: string;
  tag: string;
  tagClass: string;
  excerpt: string;
  body: string[];
  readTime?: string;
  authorName?: string;
  authorAvatar?: string;
  coverImage?: string;
  titleFont?: string;
};
