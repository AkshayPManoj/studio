'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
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
import { useAuth } from '@/contexts/auth-context';
import { collection, addDoc, serverTimestamp, query, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { firestore, storage } from '@/lib/firebase';
import type { WardrobeItem as WardrobeItemType } from '@/lib/types';

function UploadDialog({ onUpload }: { onUpload: (item: WardrobeItemType) => void }) {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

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

  const handleUpload = async () => {
    if (!file || !user) return;

    try {
      const storageRef = ref(storage, `users/${user.uid}/wardrobe/${Date.now()}_${file.name}`);
      const uploadResult = await uploadBytes(storageRef, file);
      const imageUrl = await getDownloadURL(uploadResult.ref);

      const wardrobeCollectionRef = collection(firestore, `users/${user.uid}/wardrobe`);
      const docRef = await addDoc(wardrobeCollectionRef, {
        userProfileId: user.uid,
        imageUrl,
        category,
        brand,
        color,
        createdAt: serverTimestamp(),
      });

      onUpload({
        id: docRef.id,
        userProfileId: user.uid,
        imageUrl,
        category,
        brand,
        color,
        imageHint: file.name,
      });

      toast({
        title: "Item Uploaded!",
        description: "Your new item has been added to your wardrobe.",
      });

      setFile(null);
      setPreview(null);
      setCategory('');
      setBrand('');
      setColor('');
      setOpen(false);
    } catch (error) {
      console.error("Error uploading item: ", error);
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: "There was an error uploading your item.",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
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
          <div className="grid gap-2">
            <Label htmlFor="category">Category</Label>
            <Input id="category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g., Shirt, Jeans" />
          </div>
           <div className="grid gap-2">
            <Label htmlFor="brand">Brand</Label>
            <Input id="brand" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g., Nike, Levi's" />
          </div>
           <div className="grid gap-2">
            <Label htmlFor="color">Color</Label>
            <Input id="color" value={color} onChange={(e) => setColor(e.target.value)} placeholder="e.g., Blue, Red" />
          </div>
        </div>
        <DialogFooter>
          <Button type="submit" onClick={handleUpload} disabled={!file}>Upload</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


export default function WardrobePage() {
  const { user } = useAuth();
  const [wardrobeItems, setWardrobeItems] = useState<WardrobeItemType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const q = query(collection(firestore, `users/${user.uid}/wardrobe`));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const items: WardrobeItemType[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        items.push({
            id: doc.id,
            userProfileId: data.userProfileId,
            imageUrl: data.imageUrl,
            category: data.category,
            brand: data.brand,
            color: data.color,
            imageHint: data.imageHint || 'User uploaded image',
        });
      });
      setWardrobeItems(items);
      setLoading(false);
    }, (error) => {
        console.error("Error fetching wardrobe items: ", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleUpload = (newItem: WardrobeItemType) => {
    // The onSnapshot listener will automatically update the state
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

      {loading ? (
         <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
                <Card key={i} className="overflow-hidden">
                    <CardContent className="p-0">
                        <div className="aspect-w-2 aspect-h-3 bg-muted animate-pulse" />
                        <div className="p-3 space-y-2">
                           <div className="h-4 bg-muted rounded animate-pulse w-3/4" />
                           <div className="h-3 bg-muted rounded animate-pulse w-1/2" />
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
      ) : wardrobeItems.length > 0 ? (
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
                    <p className="text-sm font-medium truncate">{item.category}</p>
                    <p className="text-xs text-muted-foreground">{item.brand || item.color}</p>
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
