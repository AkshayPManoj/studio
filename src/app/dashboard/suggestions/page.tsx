'use client';
import { OutfitGenerator } from "@/components/suggestions/outfit-generator";
import { wardrobePlaceholders } from "@/lib/placeholder-images";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { History } from 'lucide-react';
import { useUser, useFirestore, useMemoFirebase } from "@/firebase";
import { collection, query, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";
import type { WardrobeItem } from "@/lib/types";


export default function SuggestionsPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const [wardrobeItems, setWardrobeItems] = useState<WardrobeItem[]>([]);
  const [loading, setLoading] = useState(true);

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
      const items: WardrobeItem[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        items.push({
            id: doc.id,
            userProfileId: data.userProfileId,
            imageUrl: data.imageUrl,
            category: data.category,
            brand: data.brand,
            color: data.color,
            pattern: data.pattern,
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
  }, [wardrobeQuery]);

  const pastSuggestions = [
    {
      id: 1,
      date: 'Last Week',
      items: [wardrobePlaceholders[0], wardrobePlaceholders[1]],
      feedback: 'Loved it!',
    },
    {
      id: 2,
      date: 'Two Weeks Ago',
      items: [wardrobePlaceholders[2], wardrobePlaceholders[4]],
      feedback: 'Not my style.',
    },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight font-headline">Outfit Suggestions</h1>
                <p className="text-muted-foreground">
                    Let our AI help you create the perfect outfit from your wardrobe.
                </p>
            </div>
            <OutfitGenerator wardrobeItems={wardrobeItems} isLoading={loading} />
        </div>
      </div>
      <div>
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Style Feedback History
                </CardTitle>
                <CardDescription>A log of your previous suggestions and ratings.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {pastSuggestions.map(suggestion => (
                    <div key={suggestion.id} className="flex items-center justify-between p-2 rounded-lg bg-secondary/50">
                        <div>
                            <p className="text-sm font-medium">{suggestion.date}</p>
                            <p className="text-xs text-muted-foreground">{suggestion.items.length} items used</p>
                        </div>
                        <p className="text-sm font-semibold">{suggestion.feedback}</p>
                    </div>
                ))}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
