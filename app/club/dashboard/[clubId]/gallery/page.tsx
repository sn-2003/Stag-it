'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { GalleryImage } from '@/types/gallery';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/use-toast';
import { Image as ImageIcon, Upload, X, Star, ArrowLeft } from 'lucide-react';
import Image from 'next/image';

export default function GalleryManagementPage({ params }: { params: { clubId: string } }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [order, setOrder] = useState(0);

  // Fetch gallery images
  useEffect(() => {
    if (params.clubId) {
      fetchGalleryImages();
    }
  }, [params.clubId]);

  const fetchGalleryImages = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/club/${params.clubId}/gallery`);
      if (!response.ok) throw new Error('Failed to fetch gallery images');
      const data = await response.json();
      setImages(data);
    } catch (error) {
      console.error('Error fetching gallery images:', error);
      toast({
        title: 'Error',
        description: 'Failed to load gallery images',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file',
        description: 'Please select an image file',
        variant: 'destructive',
      });
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  // Handle image upload
  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    try {
      setIsUploading(true);
      
      // First upload the image to Supabase
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('clubId', params.clubId);

      const uploadResponse = await fetch('/api/upload/gallery-image', {
        method: 'POST',
        body: formData,
      });

      const uploadResult = await uploadResponse.json();
      
      if (!uploadResponse.ok) {
        throw new Error(uploadResult.error || 'Upload failed');
      }

      // Then save the image details to the database
      const response = await fetch(`/api/club/${params.clubId}/gallery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: uploadResult.url,
          caption,
          isFeatured,
          order: Number(order) || 0,
        }),
      });

      if (!response.ok) {
        // If database save fails, try to delete the uploaded file
        if (uploadResult.filePath) {
          try {
            await fetch('/api/upload/delete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                bucket: 'club-logos',
                path: uploadResult.filePath
              }),
            });
          } catch (cleanupError) {
            console.error('Failed to clean up uploaded file:', cleanupError);
          }
        }
        throw new Error('Failed to save image details');
      }

      toast({ title: 'Success', description: 'Image uploaded successfully' });
      resetForm();
      fetchGalleryImages();
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to upload image',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setPreviewUrl('');
    setCaption('');
    setIsFeatured(false);
    setOrder(0);
  };

  // Handle setting featured image
  const handleSetFeatured = async (imageId: string) => {
    try {
      const response = await fetch(`/api/club/${params.clubId}/gallery/${imageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFeatured: true }),
      });

      if (!response.ok) throw new Error('Failed to update image');
      toast({ title: 'Success', description: 'Featured image updated' });
      fetchGalleryImages();
    } catch (error) {
      console.error('Update error:', error);
      toast({
        title: 'Error',
        description: 'Failed to update image',
        variant: 'destructive',
      });
    }
  };

  // Handle image deletion
  const handleDeleteImage = async (imageId: string) => {
    if (!confirm('Are you sure you want to delete this image?')) return;

    try {
      const response = await fetch(`/api/club/${params.clubId}/gallery/${imageId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Deletion failed');
      toast({ title: 'Success', description: 'Image deleted' });
      fetchGalleryImages();
    } catch (error) {
      console.error('Deletion error:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete image',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Button variant="ghost" onClick={() => router.back()} className="mb-6">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back
      </Button>
      
      <h1 className="text-3xl font-bold mb-8">Gallery Management</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Form */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Upload New Image</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="space-y-2">
                <Label>Image</Label>
                <div className="border-2 border-dashed rounded-lg p-6 text-center">
                  {previewUrl ? (
                    <div className="relative h-48">
                      <Image
                        src={previewUrl}
                        alt="Preview"
                        fill
                        className="object-cover rounded-md"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 rounded-full w-6 h-6"
                        onClick={() => {
                          setSelectedFile(null);
                          setPreviewUrl('');
                        }}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Upload className="w-8 h-8 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Click to select an image
                      </p>
                      <Input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        id="image-upload"
                        onChange={handleFileChange}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => document.getElementById('image-upload')?.click()}
                      >
                        Select Image
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="caption">Caption (optional)</Label>
                <Input
                  id="caption"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Add a caption..."
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <Label>Featured</Label>
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={isFeatured}
                      onCheckedChange={setIsFeatured}
                      id="featured"
                    />
                    <span className="text-sm">{isFeatured ? 'Yes' : 'No'}</span>
                  </div>
                </div>

                <div className="space-y-2 w-24">
                  <Label htmlFor="order">Order</Label>
                  <Input
                    id="order"
                    type="number"
                    value={order}
                    onChange={(e) => setOrder(Number(e.target.value))}
                    min="0"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={!selectedFile || isUploading}>
                {isUploading ? 'Uploading...' : 'Upload Image'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Gallery Grid */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-semibold mb-4">Gallery Images ({images.length})</h2>
          
          {images.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed rounded-lg">
              <p className="text-muted-foreground">No images in gallery yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
              {images.map((image) => (
                <div key={image.id} className="border rounded-lg overflow-hidden">
                  <div className="relative aspect-square">
                    <Image
                      src={image.imageUrl}
                      alt={image.caption || 'Gallery image'}
                      fill
                      className="object-cover"
                    />
                    <div className="absolute top-2 right-2 flex space-x-2">
                      <Button
                        size="icon"
                        variant={image.isFeatured ? 'default' : 'outline'}
                        className={`w-8 h-8 rounded-full ${image.isFeatured ? 'bg-yellow-500 hover:bg-yellow-600' : ''}`}
                        onClick={() => !image.isFeatured && handleSetFeatured(image.id)}
                        title={image.isFeatured ? 'Featured' : 'Set as featured'}
                      >
                        <Star className={`w-4 h-4 ${image.isFeatured ? 'fill-white' : ''}`} />
                      </Button>
                      <Button
                        size="icon"
                        variant="destructive"
                        className="w-8 h-8 rounded-full"
                        onClick={() => handleDeleteImage(image.id)}
                        title="Delete image"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                    {image.isFeatured && (
                      <div className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded-md">
                        Featured
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-medium truncate">
                      {image.caption || 'No caption'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Order: {image.order}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
