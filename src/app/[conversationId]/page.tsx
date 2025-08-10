"use client";

import { useParams } from 'next/navigation';
import ChatInterface from '@/components/chat-interface';

export default function ConversationPage() {
  const params = useParams();
  const conversationId = params.conversationId as string;
  
  // Just read localStorage directly and remove it immediately
  const pendingQuestion = typeof window !== 'undefined' ? localStorage.getItem('pendingQuestion') : null;
  if (pendingQuestion && typeof window !== 'undefined') {
    localStorage.removeItem('pendingQuestion');
  }

  return (
    <div className="h-screen">
      <ChatInterface 
        key={conversationId}
        conversationId={conversationId}
        initialQuestion={pendingQuestion}
      />
    </div>
  );
}