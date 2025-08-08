import ChatInterface from "@/components/chat-interface";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background to-muted/20">
      <ChatInterface className="flex-1 flex flex-col" />
    </div>
  );
}