export interface GalleryImage {
  id: string;
  clubId: string;
  imageUrl: string;
  caption: string | null;
  isFeatured: boolean;
  order: number;
  createdAt: Date | string;
  updatedAt: Date | string;
}
