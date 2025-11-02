'use client';

import { useState } from 'react';
import Image from 'next/image';
import { wardrobePlaceholders } from '@/lib/placeholder-images';
import type { WardrobeItem } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Camera, PlusCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

function UploadDialog({ onUpload }: { onUpload: (item: WardrobeItem) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleUpload = () => {
    if (!file || !preview) return;
    const newItem: WardrobeItem = {
      id: `uploaded-${Date.now()}`,
      category: 'Uploaded',
      imageUrl: preview,
      imageHint: file.name,
    };
    onUpload(newItem);
    toast({
      title: "Item Uploaded!",
      description: "Your new item has been added to your wardrobe.",
    });
    setFile(null);
    setPreview(null);
  };

  return (
    <Dialog onOpenChange={(open) => !open && (setFile(null), setPreview(null))}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add New Item
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Upload Wardrobe Item</DialogTitle>
          <DialogDescription>
            Add a new piece of clothing to your virtual wardrobe.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid w-full max-w-sm items-center gap-1.5">
            <Label htmlFor="picture">Picture</Label>
            <Input id="picture" type="file" accept="image/*" onChange={handleFileChange} />
          </div>
          {preview && (
            <div className="flex justify-center">
              <Image src={preview} alt="Preview" width={200} height={300} className="rounded-lg object-cover" />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button type="submit" onClick={handleUpload} disabled={!file}>Upload</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


export default function WardrobePage() {
  const [wardrobeItems, setWardrobeItems] = useState<WardrobeItem[]>(wardrobePlaceholders);

  const handleUpload = (newItem: WardrobeItem) => {
    setWardrobeItems(prev => [newItem, ...prev]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">My Wardrobe</h1>
            <p className="text-muted-foreground">
                View and manage your clothing collection.
            </p>
        </div>
        <UploadDialog onUpload={handleUpload} />
      </div>

      {wardrobeItems.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {wardrobeItems.map((item) => (
            <Card key={item.id} className="overflow-hidden group animate-in fade-in-50">
              <CardContent className="p-0">
                <div className="aspect-w-2 aspect-h-3">
                  <Image
                    src={item.imageUrl}
                    alt={item.imageHint}
                    width={400}
                    height={600}
                    data-ai-hint={item.imageHint}
                    className="object-cover w-full h-full transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-3">
                    <p className="text-sm font-medium truncate">{item.imageHint}</p>
                    <p className="text-xs text-muted-foreground">{item.category}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/30 p-12 text-center h-96">
            <Camera className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No items in your wardrobe</h3>
            <p className="mb-4 mt-2 text-sm text-muted-foreground">
                Start by uploading your first clothing item.
            </p>
            <UploadDialog onUpload={handleUpload} />
        </div>
      )}
    </div>
  );
}
