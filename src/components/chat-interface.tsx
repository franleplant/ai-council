"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from 'next/navigation';
import { uuidv7 } from 'uuidv7';
import { ScrollArea } from "@/components/ui/scroll-area";
import QuestionInput from "@/components/question-input";
import MessageAndReply from "@/components/message-and-reply";
import { conversationStore } from "@/lib/conversation-store";

// Only store user messages - everything else is derived
interface UserMessage {
  id: string;
  text: string;
  date: Date;
  type: 'user';
}

export interface Props {
  className?: string;
  conversationId?: string; // Optional - if not provided, we're on the landing page
}

export default function ChatInterface(props: Props) {
  // Initialize messages with pending question from localStorage if on conversation page
  const [messages, setMessages] = useState<Array<UserMessage>>(() => {
    if (props.conversationId && typeof window !== 'undefined') {
      const pendingQuestion = localStorage.getItem('pendingQuestion');
      if (pendingQuestion) {
        console.log('Found pendingQuestion in ChatInterface:', pendingQuestion);
        localStorage.removeItem('pendingQuestion');
        
        const messageId = `user-${Date.now()}`;
        const userMessage: UserMessage = {
          id: messageId,
          text: pendingQuestion,
          date: new Date(),
          type: 'user',
        };
        
        // Add to conversation store
        conversationStore.addUserMessage(props.conversationId, messageId, pendingQuestion);
        
        return [userMessage];
      }
    }
    return [];
  });
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        setTimeout(() => {
          scrollElement.scrollTop = scrollElement.scrollHeight;
        }, 100);
      }
    }
  }, [messages]);

  const handleQuestionSubmit = (question: string) => {
    // If we're on the landing page (no conversationId), navigate to a new conversation
    if (!props.conversationId) {
      const newConversationId = uuidv7();
      // Store the question in localStorage to auto-submit on the conversation page
      localStorage.setItem('pendingQuestion', question);
      router.push(`/${newConversationId}`);
      return;
    }

    // Only add user message - council and mediator are derived from streaming queries
    const messageId = `user-${Date.now()}`;
    const userMessage: UserMessage = {
      id: messageId,
      text: question,
      date: new Date(),
      type: 'user',
    };

    // Add to conversation store
    conversationStore.addUserMessage(props.conversationId, messageId, question);

    setMessages(prev => [...prev, userMessage]);
  };

  return (
    <div className={`${props.className} flex flex-col h-full`}>
      {/* Header */}
      <div className="flex-shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="px-6 py-3">
          <h1 className="text-lg font-semibold tracking-tight">The Council</h1>
        </div>
      </div>

      {/* Chat Messages - Scrollable Area */}
      <div className="flex-1 min-h-0">
        <ScrollArea ref={scrollAreaRef} className="h-full">
          <div className="p-6">
            <div className="max-w-4xl mx-auto space-y-1">
              {messages.length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                  <div className="space-y-2">
                    <h3 className="text-lg font-medium">Welcome to the Council</h3>
                    <p className="text-sm max-w-md mx-auto">
                      Ask any question and receive wisdom from the legendary AI council:
                      Cassius the Strategist, Octavia the Diplomat, and Severus the Enforcer,
                      with final guidance from Aurelius the Meditant.
                    </p>
                  </div>
                </div>
              ) : (
                messages.map((message) => (
                  <MessageAndReply 
                    key={message.id} 
                    message={message} 
                    conversationId={props.conversationId}
                  />
                ))
              )}
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* Input Area - Fixed at Bottom */}
      <div className="flex-shrink-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="p-0 max-w-4xl mx-auto">
          <QuestionInput onSubmit={handleQuestionSubmit} />
        </div>
      </div>
    </div>
  );
}