'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useUser, useFirestore, useMemoFirebase } from '@/firebase';
import type { WardrobeItem, UserProfile } from '@/lib/types';
import { collection, query, doc, onSnapshot } from 'firebase/firestore';
import { Send, Bot, User, Loader2, Sparkles } from 'lucide-react';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { conversationalStylist } from '@/ai/flows/conversational-stylist-flow';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Skeleton } from '../ui/skeleton';

type Message = {
  id: string;
  role: 'user' | 'model';
  content: string;
};

export function ChatInterface() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isDataLoading, setIsDataLoading] = useState(true);

  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const wardrobeQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/wardrobe`));
  }, [user, firestore]);

  const profileRef = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return doc(firestore, `users/${user.uid}`);
  }, [user, firestore]);

  useEffect(() => {
    let unsubWardrobe = () => {};
    let unsubProfile = () => {};
    
    setIsDataLoading(true);

    if (wardrobeQuery) {
      unsubWardrobe = onSnapshot(wardrobeQuery, (snapshot) => {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WardrobeItem));
        setWardrobe(items);
        if (profile) setIsDataLoading(false);
      });
    }

    if (profileRef) {
      unsubProfile = onSnapshot(profileRef, (snapshot) => {
        if(snapshot.exists()) {
          setProfile(snapshot.data() as UserProfile);
        }
        if (wardrobe) setIsDataLoading(false);
      });
    }

    if (!user) {
        setIsDataLoading(false);
    }

    return () => {
      unsubWardrobe();
      unsubProfile();
    };
  }, [wardrobeQuery, profileRef, user, wardrobe, profile]);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({
        top: scrollAreaRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = { id: Date.now().toString(), role: 'user', content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
        const history = messages.map(m => ({role: m.role, content: m.content}));

        const wardrobeForAI = wardrobe.map(item => ({
            category: item.category,
            color: item.color,
            pattern: item.pattern,
            brand: item.brand
        }));

        const profileForAI = {
            stylePreferences: profile?.stylePreferences || 'Not specified',
            sizes: profile?.sizes || 'Not specified',
        };

      const result = await conversationalStylist({ 
        userMessage: input, 
        history,
        wardrobe: wardrobeForAI,
        profile: profileForAI,
      });

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: result.response,
      };
      setMessages((prev) => [...prev, aiMessage]);

    } catch (error) {
      console.error("AI chat error:", error);
      toast({
        variant: "destructive",
        title: "AI Error",
        description: "The AI stylist is taking a break. Please try again later."
      });
       setMessages(prev => prev.slice(0, -1)); // remove user message on error
    } finally {
      setIsLoading(false);
    }
  };

  if (isDataLoading) {
      return (
          <div className="flex flex-col flex-grow space-y-4">
              <Skeleton className="h-24" />
              <Skeleton className="h-16" />
              <Skeleton className="h-24" />
          </div>
      )
  }

  return (
    <div className="flex flex-col flex-grow bg-card border rounded-lg">
      <ScrollArea className="flex-grow p-4" ref={scrollAreaRef}>
        <div className="space-y-6">
          {messages.length === 0 && (
            <div className="text-center text-muted-foreground p-8 flex flex-col items-center">
                <Sparkles className="w-10 h-10 mb-4 text-primary" />
                <h3 className="font-semibold text-lg">Welcome to your AI Stylist!</h3>
                <p>Ask me anything about fashion, what to wear, or how to combine items in your wardrobe.</p>
                <p className='text-xs mt-2'>e.g., "What should I wear for a casual date?"</p>
            </div>
          )}
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                'flex items-start gap-3',
                message.role === 'user' ? 'justify-end' : 'justify-start'
              )}
            >
                {message.role === 'model' && (
                    <Avatar className="w-8 h-8 border">
                        <AvatarFallback><Bot className="w-5 h-5 text-primary" /></AvatarFallback>
                    </Avatar>
                )}
                <div
                    className={cn(
                    'max-w-md rounded-lg p-3 text-sm',
                    message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary'
                    )}
                >
                    {message.content}
                </div>
                 {message.role === 'user' && (
                    <Avatar className="w-8 h-8 border">
                        <AvatarFallback><User className="w-5 h-5" /></AvatarFallback>
                    </Avatar>
                )}
            </div>
          ))}
           {isLoading && (
                <div className="flex items-start gap-3 justify-start">
                    <Avatar className="w-8 h-8 border">
                        <AvatarFallback><Bot className="w-5 h-5 text-primary" /></AvatarFallback>
                    </Avatar>
                    <div className="bg-secondary rounded-lg p-3 flex items-center">
                        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                    </div>
                </div>
            )}
        </div>
      </ScrollArea>
      <div className="p-4 border-t">
        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your AI stylist..."
            className="flex-grow"
            disabled={isLoading}
          />
          <Button type="submit" disabled={isLoading || !input.trim()} size="icon">
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
