"use client";

import { useParams } from 'next/navigation';
import ChatInterface from '@/components/chat-interface';

export default function ConversationPage() {
  const params = useParams();
  const conversationId = params.conversationId as string;

  return (
    <div className="h-screen">
      <ChatInterface 
        key={conversationId}
        conversationId={conversationId}
      />
    </div>
  );
}