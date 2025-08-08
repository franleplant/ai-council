"use client";

import { useState, useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import QuestionInput from "@/components/question-input";
import MessageAndReply from "@/components/message-and-reply";

// Simple message type
interface Message {
  id: string;
  text: string;
  date: Date;
  type: 'user' | 'council' | 'mediator';
  member?: string; // for council messages
}

export interface Props {
  className?: string;
}

export default function ChatInterface({ className }: Props) {
  const [messages, setMessages] = useState<Array<Message>>([]);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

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
    const questionId = Date.now().toString();
    
    // Add user message
    const userMessage: Message = {
      id: `user-${questionId}`,
      text: question,
      date: new Date(),
      type: 'user',
    };
    
    // Add council messages (they'll handle their own streaming)
    const councilMessages: Array<Message> = [
      {
        id: `council-analytical-${questionId}`,
        text: '', // Will be populated by streaming
        date: new Date(),
        type: 'council',
        member: 'analytical',
      },
      {
        id: `council-creative-${questionId}`,
        text: '', // Will be populated by streaming
        date: new Date(),
        type: 'council',
        member: 'creative',
      },
      {
        id: `council-practical-${questionId}`,
        text: '', // Will be populated by streaming
        date: new Date(),
        type: 'council',
        member: 'practical',
      },
    ];
    
    // Add mediator message (will be shown when council completes)
    const mediatorMessage: Message = {
      id: `mediator-${questionId}`,
      text: '', // Will be populated by streaming
      date: new Date(),
      type: 'mediator',
    };

    // Add all messages to the array
    setMessages(prev => [...prev, userMessage, ...councilMessages, mediatorMessage]);
  };

  return (
    <div className={`${className} flex flex-col h-full`}>
      {/* Header */}
      <div className="flex-shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="px-6 py-3">
          <h1 className="text-lg font-semibold tracking-tight">Council AI</h1>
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
                    <h3 className="text-lg font-medium">Welcome to Council AI</h3>
                    <p className="text-sm max-w-md mx-auto">
                      Ask any question and get insights from three specialized AI perspectives:
                      analytical reasoning, creative synthesis, and practical problem-solving.
                    </p>
                  </div>
                </div>
              ) : (
                messages.map((message) => (
                  <MessageAndReply key={message.id} message={message} />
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