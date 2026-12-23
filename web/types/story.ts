export type StoryPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  location: string;
  author: string;
  coverImage: string;
  coverImagePublicId?: string;
  coverAlt: string;
  status: "draft" | "published";
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
};
