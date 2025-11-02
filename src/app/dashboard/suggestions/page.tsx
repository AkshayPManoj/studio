import { OutfitGenerator } from "@/components/suggestions/outfit-generator";
import { wardrobePlaceholders } from "@/lib/placeholder-images";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { History } from 'lucide-react';

export default function SuggestionsPage() {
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
            <OutfitGenerator wardrobeItems={wardrobePlaceholders} />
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
