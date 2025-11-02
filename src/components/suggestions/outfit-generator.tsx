'use client';

import type { WardrobeItem } from '@/lib/types';
import { useState } from 'react';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '../ui/card';
import Image from 'next/image';
import { Checkbox } from '../ui/checkbox';
import { generateOutfitSuggestions } from '@/ai/flows/generate-outfit-suggestions';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Sparkles, ExternalLink, ThumbsUp, ThumbsDown } from 'lucide-react';
import type { GenerateOutfitSuggestionsOutput } from '@/ai/flows/generate-outfit-suggestions';
import { Skeleton } from '../ui/skeleton';
import Link from 'next/link';
import { useUser, useFirestore } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

async function urlToDataUri(url: string): Promise<string> {
    // This function can fail on cross-origin requests in the browser.
    // A server-side proxy would be needed for a robust solution.
    try {
        const response = await fetch(url);
        if (!response.ok) {
            console.warn(`Failed to fetch image for data URI conversion: ${response.statusText}`);
            // Return a placeholder or the original URL if fetching fails
            return url;
        }
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.warn('Error converting URL to data URI:', error);
        return url; // Fallback to URL
    }
}

function SuggestionFeedback({ suggestion }: { suggestion: GenerateOutfitSuggestionsOutput['outfitSuggestions'][0] }) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [feedback, setFeedback] = useState('');
  const [rating, setRating] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFeedbackSubmit = async () => {
    if (!rating) {
      toast({
        variant: 'destructive',
        title: 'Rating required',
        description: 'Please select thumbs up or down.',
      });
      return;
    }
    if (!user || !firestore) return;

    setIsSubmitting(true);
    try {
      const feedbackCollectionRef = collection(firestore, `users/${user.uid}/feedback`);
      await addDoc(feedbackCollectionRef, {
        userProfileId: user.uid,
        feedbackText: `${suggestion.title}: ${feedback}`,
        rating: rating,
        date: serverTimestamp(),
      });
      toast({
        title: 'Feedback Submitted',
        description: 'Thanks for helping us improve!',
      });
      setRating(null);
      setFeedback('');
    } catch (error) {
      console.error('Error submitting feedback:', error);
      toast({
        variant: 'destructive',
        title: 'Submission Failed',
        description: 'Could not save your feedback.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <CardFooter className="flex flex-col items-start gap-4 pt-4 border-t">
        <div className="flex items-center gap-2">
            <p className="text-sm font-medium">Rate this suggestion:</p>
            <Button
                variant={rating === 5 ? 'default' : 'outline'}
                size="icon"
                onClick={() => setRating(5)}
                className="h-8 w-8"
            >
                <ThumbsUp className="h-4 w-4" />
            </Button>
            <Button
                variant={rating === 1 ? 'destructive' : 'outline'}
                size="icon"
                onClick={() => setRating(1)}
                className="h-8 w-8"
            >
                <ThumbsDown className="h-4 w-4" />
            </Button>
        </div>
        <div className="w-full space-y-2">
            <Label htmlFor={`feedback-${suggestion.title.replace(/\s/g, '')}`} className="text-sm font-medium">Any comments? (Optional)</Label>
            <Textarea
                id={`feedback-${suggestion.title.replace(/\s/g, '')}`}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="e.g., 'Loved the shoes, but the shirt was not my style.'"
                className="min-h-[60px]"
            />
        </div>
        <Button onClick={handleFeedbackSubmit} disabled={isSubmitting || !rating}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Submit Feedback
        </Button>
    </CardFooter>
  );
}


export function OutfitGenerator({ wardrobeItems, isLoading }: { wardrobeItems: WardrobeItem[], isLoading: boolean }) {
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [stylePreferences, setStylePreferences] = useState('A casual and comfortable look for a weekend outing.');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GenerateOutfitSuggestionsOutput | null>(null);
  const { toast } = useToast();

  const handleToggleItem = (itemId: string) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const handleGenerate = async () => {
    if (selectedItems.size === 0) {
      toast({
        variant: 'destructive',
        title: 'No items selected',
        description: 'Please select at least one item from your wardrobe.',
      });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
        const selectedItemObjects = wardrobeItems.filter(item => selectedItems.has(item.id));
        
        // Pass Firebase Storage URLs directly to the flow
        const wardrobeItemImageUrls = selectedItemObjects.map(item => item.imageUrl);

        const response = await generateOutfitSuggestions({
            wardrobeItems: wardrobeItemImageUrls,
            stylePreferences,
        });
        
        setResult(response);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: error.message || 'There was an error generating outfit suggestions.',
      });
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="space-y-6">
        <div className="space-y-2">
            <h2 className="text-xl font-semibold font-headline">1. Select Items</h2>
            <p className="text-sm text-muted-foreground">Choose the items you want to build an outfit around.</p>
        </div>
        
        {isLoading ? (
             <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="rounded-lg aspect-[2/3]" />
                ))}
            </div>
        ) : (
            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {wardrobeItems.map(item => (
                <Card
                    key={item.id}
                    className={`overflow-hidden group cursor-pointer transition-all ${selectedItems.has(item.id) ? 'ring-2 ring-primary' : ''}`}
                    onClick={() => handleToggleItem(item.id)}
                >
                    <CardContent className="p-0 relative">
                    <Checkbox
                        checked={selectedItems.has(item.id)}
                        className="absolute top-2 right-2 z-10 bg-background"
                        aria-label={`Select ${item.imageHint}`}
                    />
                    <div className="aspect-[2/3]">
                        <Image
                            src={item.imageUrl}
                            alt={item.imageHint}
                            width={400}
                            height={600}
                            data-ai-hint={item.imageHint}
                            className="object-cover w-full h-full"
                        />
                    </div>
                    </CardContent>
                </Card>
                ))}
            </div>
        )}

        <div className="space-y-2">
            <h2 className="text-xl font-semibold font-headline">2. Describe Your Vibe</h2>
            <Label htmlFor="style-prefs">What's the occasion or style you're going for?</Label>
            <Textarea
                id="style-prefs"
                value={stylePreferences}
                onChange={(e) => setStylePreferences(e.target.value)}
                placeholder="e.g., 'A professional look for a client meeting' or 'Something fun for a music festival'"
            />
        </div>

        <Button onClick={handleGenerate} disabled={loading || isLoading} size="lg">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            Generate Outfits
        </Button>

        {loading && (
            <div className="text-center p-8 border-2 border-dashed rounded-lg">
                <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Our AI stylist is thinking... this may take a moment.</p>
            </div>
        )}

        {result && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold font-headline">Here are your suggestions!</h2>
            {result.outfitSuggestions.map((suggestion, index) => (
              <Card key={index} className="animate-in fade-in-50">
                <CardHeader>
                  <CardTitle>{suggestion.title}</CardTitle>
                  <CardDescription>{suggestion.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <h4 className="font-semibold">Outfit Items:</h4>
                  <ul className="list-disc list-inside space-y-2">
                    {suggestion.items.map((item, itemIndex) => (
                      <li key={itemIndex}>
                        {item.name} - <span className="text-muted-foreground">{item.description}</span>
                        {item.partner && item.url && (
                          <Button variant="link" asChild className="p-1 h-auto">
                            <Link href={item.url} target="_blank" rel="noopener noreferrer">
                              View on {item.partner}
                              <ExternalLink className="ml-1 h-3 w-3" />
                            </Link>
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <SuggestionFeedback suggestion={suggestion} />
              </Card>
            ))}
          </div>
        )}
    </div>
  );
}
