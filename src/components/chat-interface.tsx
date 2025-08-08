"use client";

import { useState, useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { QuestionInput } from "@/components/question-input";
import ChatMessage from "@/components/chat-message";
import { useCouncilQuery, useMediatorQuery } from "@/lib/hooks/use-council";
import type { ChatMessage as ChatMessageType, CouncilSession } from "@/types";
import type { CouncilMember } from "@/lib/config";

export interface Props {
  className?: string;
}

export default function ChatInterface({ className }: Props) {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [currentSession, setCurrentSession] = useState<CouncilSession | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const councilMutation = useCouncilQuery();
  const mediatorMutation = useMediatorQuery();

  // Auto-scroll to bottom when new messages are added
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

  const handleQuestionSubmit = async (question: string) => {
    const sessionId = Date.now().toString();
    
    // Add user question to messages
    const userMessage: ChatMessageType = {
      id: `user-${sessionId}`,
      content: question,
      role: 'user',
      timestamp: new Date(),
      type: 'user-question',
    };

    setMessages(prev => [...prev, userMessage]);

    // Create new session
    const newSession: CouncilSession = {
      id: sessionId,
      question,
      councilResponses: [],
      timestamp: new Date(),
      status: 'council-responding',
    };

    setCurrentSession(newSession);

    // Add loading council member messages
    const councilMembers: CouncilMember[] = ['analytical', 'creative', 'practical'];
    const loadingMessages: ChatMessageType[] = councilMembers.map((member) => ({
      id: `council-${member}-${sessionId}`,
      content: '',
      role: 'assistant',
      timestamp: new Date(),
      type: 'council-response',
      member,
      isLoading: true,
      isCollapsed: true, // Start collapsed
    }));

    setMessages(prev => [...prev, ...loadingMessages]);

    try {
      // Get council responses
      const councilResponses = await councilMutation.mutateAsync(question);
      
      // Update council messages with responses
      setMessages(prev => prev.map(msg => {
        if (msg.type === 'council-response' && msg.member) {
          const response = councilResponses.find(r => r.member === msg.member);
          if (response) {
            return {
              ...msg,
              content: response.content,
              timestamp: new Date(response.timestamp),
              isLoading: false,
              error: response.error,
            };
          }
        }
        return msg;
      }));

      const updatedSession: CouncilSession = {
        ...newSession,
        councilResponses: councilResponses.map(response => ({
          ...response,
          timestamp: new Date(response.timestamp),
        })),
        status: 'mediating',
      };

      setCurrentSession(updatedSession);

      // Add loading mediator message
      const mediatorMessage: ChatMessageType = {
        id: `mediator-${sessionId}`,
        content: '',
        role: 'assistant',
        timestamp: new Date(),
        type: 'mediator-response',
        isLoading: true,
      };

      setMessages(prev => [...prev, mediatorMessage]);

      // Get mediator response
      const mediatorResponse = await mediatorMutation.mutateAsync({
        question,
        councilResponses,
      });

      // Update mediator message with response
      setMessages(prev => prev.map(msg => {
        if (msg.id === `mediator-${sessionId}`) {
          return {
            ...msg,
            content: mediatorResponse.content,
            timestamp: mediatorResponse.timestamp,
            isLoading: false,
          };
        }
        return msg;
      }));

      const finalSession: CouncilSession = {
        ...updatedSession,
        mediatorResponse: {
          content: mediatorResponse.content,
          timestamp: mediatorResponse.timestamp,
        },
        status: 'completed',
      };

      setCurrentSession(finalSession);

    } catch (error) {
      console.error("Session error:", error);
      
      // Update any loading messages with error state
      setMessages(prev => prev.map(msg => {
        if (msg.isLoading) {
          return {
            ...msg,
            isLoading: false,
            error: error instanceof Error ? error.message : 'Unknown error occurred',
          };
        }
        return msg;
      }));

      setCurrentSession(prev => prev ? {
        ...prev,
        status: 'error',
      } : null);
    }
  };

  const handleToggleCollapse = (messageId: string) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === messageId) {
        return {
          ...msg,
          isCollapsed: !msg.isCollapsed,
        };
      }
      return msg;
    }));
  };

  const isLoading = currentSession?.status === 'council-responding' || currentSession?.status === 'mediating';

  return (
    <div className={`${className} flex flex-col h-full`}>
      {/* Header */}
      <div className="flex-shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="p-6">
          <h1 className="text-2xl font-bold tracking-tight">Council AI</h1>
          <p className="text-muted-foreground">
            Get comprehensive perspectives from three AI council members synthesized into balanced recommendations.
          </p>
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
                  <ChatMessage
                    key={message.id}
                    message={message}
                    onToggleCollapse={handleToggleCollapse}
                  />
                ))
              )}
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* Input Area - Fixed at Bottom */}
      <div className="flex-shrink-0  bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="p-0 max-w-4xl mx-auto">
          <QuestionInput
            onSubmit={handleQuestionSubmit}
            isLoading={isLoading}
            disabled={isLoading}
          />
        </div>
      </div>
    </div>
  );
}