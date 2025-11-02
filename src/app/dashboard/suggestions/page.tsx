'use client';
import { OutfitGenerator } from "@/components/suggestions/outfit-generator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { History, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useUser, useFirestore, useMemoFirebase } from "@/firebase";
import { collection, query, onSnapshot, orderBy } from "firebase/firestore";
import { useEffect, useState } from "react";
import type { WardrobeItem, StyleFeedback } from "@/lib/types";
import { formatDistanceToNow } from 'date-fns';


export default function SuggestionsPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const [wardrobeItems, setWardrobeItems] = useState<WardrobeItem[]>([]);
  const [feedbackHistory, setFeedbackHistory] = useState<StyleFeedback[]>([]);
  const [loading, setLoading] = useState(true);

  const wardrobeQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/wardrobe`));
  }, [user, firestore]);

  const feedbackQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/feedback`), orderBy('date', 'desc'));
  }, [user, firestore]);


  useEffect(() => {
    if (!wardrobeQuery) {
        setLoading(!user);
        return;
    }

    setLoading(true);
    const unsubWardrobe = onSnapshot(wardrobeQuery, (querySnapshot) => {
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
    
    const unsubFeedback = onSnapshot(feedbackQuery, (querySnapshot) => {
      const history: StyleFeedback[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        history.push({
            id: doc.id,
            userProfileId: data.userProfileId,
            feedbackText: data.feedbackText,
            rating: data.rating,
            date: data.date?.toDate(),
        });
      });
      setFeedbackHistory(history);
    }, (error) => {
        console.error("Error fetching feedback history: ", error);
    });


    return () => {
        unsubWardrobe();
        unsubFeedback();
    }
  }, [wardrobeQuery, feedbackQuery]);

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
                {feedbackHistory.length > 0 ? feedbackHistory.map(suggestion => (
                    <div key={suggestion.id} className="flex items-start justify-between p-2 rounded-lg bg-secondary/50">
                        <div className="flex-1">
                            <p className="text-sm font-medium truncate">{suggestion.feedbackText}</p>
                            <p className="text-xs text-muted-foreground">
                              {suggestion.date ? formatDistanceToNow(suggestion.date, { addSuffix: true }) : 'Just now'}
                            </p>
                        </div>
                        {suggestion.rating === 5 && <ThumbsUp className="h-5 w-5 text-green-600 ml-2" />}
                        {suggestion.rating === 1 && <ThumbsDown className="h-5 w-5 text-red-600 ml-2" />}
                    </div>
                )) : (
                    <p className="text-sm text-muted-foreground text-center py-4">No feedback yet.</p>
                )}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
