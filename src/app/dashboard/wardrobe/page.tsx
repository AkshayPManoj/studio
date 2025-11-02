'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Camera, PlusCircle, Trash2, Loader2, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp, query, onSnapshot, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '@/lib/firebase';
import type { WardrobeItem as WardrobeItemType } from '@/lib/types';
import { analyzeWardrobeItem } from '@/ai/flows/analyze-wardrobe-item-flow';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from '@/components/ui/skeleton';


function UploadDialog({ onUpload }: { onUpload: (item: WardrobeItemType) => void }) {
  const { user } = useUser();
  const firestore = useFirestore();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const resetDialog = () => {
    setFile(null);
    setPreview(null);
    setIsUploading(false);
    setIsAnalyzing(false);
    if(fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  }

  const handleUpload = async () => {
    if (!file || !user || !firestore) return;

    setIsUploading(true);
    setIsAnalyzing(false);

    try {
      // 1. Upload image to Firebase Storage
      const storageRef = ref(storage, `users/${user.uid}/wardrobe/${Date.now()}_${file.name}`);
      const uploadResult = await uploadBytes(storageRef, file);
      const imageUrl = await getDownloadURL(uploadResult.ref);

      // 2. Analyze the image with Genkit
      setIsAnalyzing(true);
      if(!preview) throw new Error("Image preview not available for analysis.");

      const analysisResult = await analyzeWardrobeItem({ photoDataUri: preview });

      // 3. Save item to Firestore
      const wardrobeCollectionRef = collection(firestore, `users/${user.uid}/wardrobe`);
      const newDocData = {
        userProfileId: user.uid,
        imageUrl,
        category: analysisResult.category,
        brand: '',
        color: analysisResult.color,
        pattern: analysisResult.pattern,
        imageHint: file.name,
        createdAt: serverTimestamp(),
      };
      const docRef = await addDoc(wardrobeCollectionRef, newDocData);

      onUpload({
        id: docRef.id,
        ...newDocData,
      });

      toast({
        title: "Item Added!",
        description: "Your new item has been analyzed and added to your wardrobe.",
      });

      resetDialog();
      setOpen(false);
    } catch (error) {
      console.error("Error uploading item: ", error);
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: "There was an error uploading your item. Please try again.",
      });
      setIsUploading(false);
      setIsAnalyzing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
        if(!isOpen) resetDialog();
        setOpen(isOpen);
    }}>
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
            Add a new piece of clothing to your virtual wardrobe. We'll analyze it for you.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid w-full max-w-sm items-center gap-1.5">
            <Label htmlFor="picture">Picture</Label>
            <Input id="picture" type="file" accept="image/*" onChange={handleFileChange} ref={fileInputRef} />
          </div>
          {preview && (
            <div className="relative flex justify-center">
              <Image src={preview} alt="Preview" width={200} height={300} className="rounded-lg object-cover" />
               {(isUploading || isAnalyzing) && (
                <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center rounded-lg">
                    <Loader2 className="h-8 w-8 animate-spin text-white" />
                    <p className="text-sm text-white mt-2">
                        {isAnalyzing ? 'Analyzing item...' : 'Uploading...'}
                    </p>
                </div>
            )}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button type="submit" onClick={handleUpload} disabled={!file || isUploading}>
            {isUploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Upload & Analyze
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


function WardrobeItem({ item, onDelete }: { item: WardrobeItemType; onDelete: (item: WardrobeItemType) => void; }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedItem, setEditedItem] = useState(item);
  const firestore = useFirestore();

  const handleSave = async () => {
    if (!firestore) return;
    const itemRef = doc(firestore, `users/${item.userProfileId}/wardrobe`, item.id);
    await updateDoc(itemRef, {
        category: editedItem.category,
        brand: editedItem.brand,
        color: editedItem.color,
        pattern: editedItem.pattern,
    });
    setIsEditing(false);
  };
  
  return (
    <Card className="overflow-hidden group animate-in fade-in-50">
      <CardContent className="p-0 relative">
        <div className="aspect-[2/3] w-full">
          <Image
            src={item.imageUrl}
            alt={item.imageHint}
            width={400}
            height={600}
            data-ai-hint={item.imageHint}
            className="object-cover w-full h-full transition-transform duration-300 group-hover:scale-105"
          />
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="icon" className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete this item from your wardrobe. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => onDelete(item)}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <div className="p-3 space-y-1">
            {isEditing ? (
                <Input value={editedItem.category} onChange={(e) => setEditedItem({...editedItem, category: e.target.value})} className="h-8 text-sm" />
            ) : (
                <p className="text-sm font-medium truncate" onClick={() => setIsEditing(true)}>{item.category}</p>
            )}
            {isEditing ? (
                 <Input value={editedItem.color} onChange={(e) => setEditedItem({...editedItem, color: e.target.value})} placeholder="Color" className="h-7 text-xs" />
            ) : (
                <p className="text-xs text-muted-foreground capitalize" onClick={() => setIsEditing(true)}>{item.color}</p>
            )}
             {isEditing ? (
                 <Input value={editedItem.pattern} onChange={(e) => setEditedItem({...editedItem, pattern: e.target.value})} placeholder="Pattern" className="h-7 text-xs" />
            ) : (
                <p className="text-xs text-muted-foreground" onClick={() => setIsEditing(true)}>{item.pattern}</p>
            )}
            {isEditing && <Button onClick={handleSave} size="sm" className="mt-2">Save</Button>}
        </div>
      </CardContent>
    </Card>
  )
}


export default function WardrobePage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const [wardrobeItems, setWardrobeItems] = useState<WardrobeItemType[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const wardrobeQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/wardrobe`));
  }, [user, firestore]);

  useEffect(() => {
    if (!wardrobeQuery) {
        setLoading(!user);
        return;
    }
    
    setLoading(true);
    const unsubscribe = onSnapshot(wardrobeQuery, (querySnapshot) => {
      const items = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WardrobeItemType));
      setWardrobeItems(items);
      setLoading(false);
    }, (error) => {
        console.error("Error fetching wardrobe items: ", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not fetch wardrobe items."
        })
        setLoading(false);
    });

    return () => unsubscribe();
  }, [wardrobeQuery, toast]);

  const handleUpload = (newItem: WardrobeItemType) => {
    // The onSnapshot listener will automatically update the state
  };
  
  const handleDelete = async (itemToDelete: WardrobeItemType) => {
    if (!user || !firestore) return;
    try {
        // Delete from Firestore
        const itemRef = doc(firestore, `users/${user.uid}/wardrobe`, itemToDelete.id);
        await deleteDoc(itemRef);

        // Delete from Storage
        const imageRef = ref(storage, itemToDelete.imageUrl);
        await deleteObject(imageRef);

        toast({
            title: "Item Deleted",
            description: "The item has been removed from your wardrobe."
        });
    } catch (error) {
        console.error("Error deleting item:", error);
        toast({
            variant: "destructive",
            title: "Deletion Failed",
            description: "There was an error deleting the item.",
        });
    }
  }


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">My Wardrobe</h1>
            <p className="text-muted-foreground">
                View and manage your clothing collection. AI will analyze new items.
            </p>
        </div>
        <UploadDialog onUpload={handleUpload} />
      </div>

      {loading ? (
         <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
               <Skeleton key={i} className="w-full aspect-[2/3] rounded-lg" />
            ))}
        </div>
      ) : wardrobeItems.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {wardrobeItems.map((item) => (
             <WardrobeItem key={item.id} item={item} onDelete={handleDelete} />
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
