import { ChatInterface } from "@/components/stylist/chat-interface";

export default function StylistPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-10rem)]">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight font-headline">AI Stylist</h1>
        <p className="text-muted-foreground">
          Chat with your personal AI stylist for fashion advice.
        </p>
      </div>
      <ChatInterface />
    </div>
  );
}
