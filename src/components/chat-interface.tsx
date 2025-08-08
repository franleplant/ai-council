"use client";

import { useState, useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import QuestionInput from "@/components/question-input";
import ChatMessage from "@/components/chat-message";
import useCouncilStreaming from "@/lib/hooks/use-council-streaming";
import type { ChatMessage as ChatMessageType, CouncilSession, CouncilResponse } from "@/types";
import type { CouncilMember } from "@/lib/config";

export interface Props {
  className?: string;
}

export default function ChatInterface({ className }: Props) {
  const [messages, setMessages] = useState<Array<ChatMessageType>>([]);
  const [currentSession, setCurrentSession] = useState<CouncilSession | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<string>("");
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const {
    isLoading,
    hasError,
    areAllComplete,
    mediatorMutation,
    queries,
  } = useCouncilStreaming({ question: currentQuestion });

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
  }, [messages, queries]);

  // Update messages when TanStack Query state changes
  useEffect(() => {
    if (!currentSession || !isLoading) return;
    
    setMessages(prev => prev.map(msg => {
      if (msg.type === 'council-response' && msg.member) {
        const query = queries[msg.member];
        if (query) {
          return {
            ...msg,
            content: query.data ? query.data.join('') : '',
            isLoading: query.isLoading,
            error: query.error?.message,
          };
        }
      }
      return msg;
    }));
  }, [queries, currentSession, isLoading]);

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
    const councilMembers: Array<CouncilMember> = ['analytical', 'creative', 'practical'];
    const loadingMessages: Array<ChatMessageType> = councilMembers.map((member) => ({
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

    // Start streaming with TanStack Query
    setCurrentQuestion(question);

    // Wait for all council responses to complete
    // This will be handled by the useEffect that watches areAllComplete
  };

  // Handle when all council members complete
  useEffect(() => {
    if (areAllComplete && currentSession && currentSession.status === 'council-responding') {
      const handleMediatorResponse = async () => {
        try {
          const councilResponses: Array<CouncilResponse> = [
            queries.analytical.data ? {
              member: 'analytical' as const,
              content: queries.analytical.data.join(''),
              timestamp: new Date(),
            } : null,
            queries.creative.data ? {
              member: 'creative' as const,
              content: queries.creative.data.join(''),
              timestamp: new Date(),
            } : null,
            queries.practical.data ? {
              member: 'practical' as const,
              content: queries.practical.data.join(''),
              timestamp: new Date(),
            } : null,
          ].filter((response): response is CouncilResponse => response !== null);
          
          const updatedSession: CouncilSession = {
            ...currentSession,
            councilResponses,
            status: 'mediating',
          };

          setCurrentSession(updatedSession);

          // Add loading mediator message
          const mediatorMessage: ChatMessageType = {
            id: `mediator-${currentSession.id}`,
            content: '',
            role: 'assistant',
            timestamp: new Date(),
            type: 'mediator-response',
            isLoading: true,
          };

          setMessages(prev => [...prev, mediatorMessage]);

          // Get mediator response
          const mediatorResponse = await mediatorMutation.mutateAsync({
            question: currentSession.question,
            councilResponses,
          });

          // Update mediator message with response
          setMessages(prev => prev.map(msg => {
            if (msg.id === `mediator-${currentSession.id}`) {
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
          setCurrentQuestion("");

        } catch (error) {
          console.error("Mediator error:", error);
          setCurrentSession(prev => prev ? {
            ...prev,
            status: 'error',
          } : null);
        }
      };

      handleMediatorResponse();
    }
  }, [areAllComplete, currentSession, mediatorMutation, queries]);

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

  const isCurrentlyLoading = currentSession?.status === 'council-responding' || currentSession?.status === 'mediating';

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
            isLoading={isCurrentlyLoading}
            disabled={isCurrentlyLoading}
          />
        </div>
      </div>
    </div>
  );
}