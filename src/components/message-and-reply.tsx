"use client";

import { useState } from "react";
import { useCouncilMemberStream, useMediatorQuery } from "@/lib/hooks/use-council";
import MarkdownRenderer from "@/components/markdown-renderer";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { conversationStore } from "@/lib/conversation-store";
import { getModelForRole, getModelDisplayName } from "@/lib/config";

interface Message {
  id: string;
  text: string;
  date: Date;
  type: 'user';
}

export interface Props {
  message: Message;
  conversationId?: string;
}

export default function MessageAndReply(props: Props) {
  const [councilCollapsed, setCouncilCollapsed] = useState({
    left: true,
    middle: true,
    right: true,
  });

  // Only user messages are stored - derive everything else from streaming
  if (props.message.type !== 'user') return null;

  const question = props.message.text;

  // Get conversation history for context (if conversationId provided)
  // Only send last 3 exchanges (6 messages) to keep context manageable
  const conversationHistory = props.conversationId ? 
    conversationStore.getContextMessages(props.conversationId, 6) : [];

  // Stream all council members for this user message
  const leftQuery = useCouncilMemberStream({
    member: 'left',
    question,
    conversationId: props.conversationId,
    conversationHistory,
    enabled: !!props.conversationId,
  });

  const middleQuery = useCouncilMemberStream({
    member: 'middle',
    question,
    conversationId: props.conversationId,
    conversationHistory,
    enabled: !!props.conversationId,
  });

  const rightQuery = useCouncilMemberStream({
    member: 'right',
    question,
    conversationId: props.conversationId,
    conversationHistory,
    enabled: !!props.conversationId,
  });

  // Check if all council members are complete
  const areAllComplete = leftQuery.isSuccess && middleQuery.isSuccess && rightQuery.isSuccess;

  // Build council responses for mediator
  const councilResponses = areAllComplete ? [
    { member: 'left' as const, content: leftQuery.data?.join('') || '', timestamp: props.message.date },
    { member: 'middle' as const, content: middleQuery.data?.join('') || '', timestamp: props.message.date },
    { member: 'right' as const, content: rightQuery.data?.join('') || '', timestamp: props.message.date },
  ] : [];

  // Store assistant responses in conversation store when they complete
  if (leftQuery.isSuccess && leftQuery.data && props.conversationId) {
    const content = leftQuery.data.join('');
    if (content) {
      conversationStore.addAssistantMessage(props.conversationId, `assistant-left-${props.message.id}`, content, 'left');
    }
  }
  if (middleQuery.isSuccess && middleQuery.data && props.conversationId) {
    const content = middleQuery.data.join('');
    if (content) {
      conversationStore.addAssistantMessage(props.conversationId, `assistant-middle-${props.message.id}`, content, 'middle');
    }
  }
  if (rightQuery.isSuccess && rightQuery.data && props.conversationId) {
    const content = rightQuery.data.join('');
    if (content) {
      conversationStore.addAssistantMessage(props.conversationId, `assistant-right-${props.message.id}`, content, 'right');
    }
  }

  // Stream mediator response when council is complete
  const mediatorQuery = useMediatorQuery({
    question,
    councilResponses,
    enabled: areAllComplete,
  });

  const councilMembers = [
    { 
      id: 'left', 
      query: leftQuery, 
      name: 'Cassius – The Strategist', 
      avatar: 'C', 
      color: 'bg-blue-500',
      model: getModelDisplayName(getModelForRole('left'))
    },
    { 
      id: 'middle', 
      query: middleQuery, 
      name: 'Octavia – The Diplomat', 
      avatar: 'O', 
      color: 'bg-purple-500',
      model: getModelDisplayName(getModelForRole('middle'))
    },
    { 
      id: 'right', 
      query: rightQuery, 
      name: 'Severus – The Enforcer', 
      avatar: 'S', 
      color: 'bg-green-500',
      model: getModelDisplayName(getModelForRole('right'))
    },
  ];

  return (
    <div className="space-y-1">
      {/* User Message */}
      <div className="flex gap-3 py-2">
        <div className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">
          U
        </div>
        <div className="flex-1 min-w-0">
          <div className="bg-muted rounded-lg p-3">
            <p className="text-sm">{props.message.text}</p>
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {props.message.date.toLocaleTimeString()}
          </div>
        </div>
      </div>

      {/* Council Responses - Show immediately, stream as they arrive */}
      {councilMembers.map(({ id, query, name, avatar, color, model }) => {
        const isCollapsed = councilCollapsed[id as keyof typeof councilCollapsed];
        const content = query.data ? query.data.join('') : '';
        const isStreaming = query.data && query.data.length > 0 && !query.isSuccess;
        
        return (
          <div key={id} className="flex gap-3 py-2">
            <div className={`flex-shrink-0 w-8 h-8 ${color} text-white rounded-full flex items-center justify-center text-sm font-medium`}>
              {avatar}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCouncilCollapsed(prev => ({ ...prev, [id]: !prev[id as keyof typeof prev] }))}
                  className="h-auto p-1"
                >
                  {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  <span className="text-sm font-medium">{name}</span>
                  <span className="ml-2 text-xs text-muted-foreground font-normal">({model})</span>
                </Button>
                {query.error && <div className="text-xs text-red-600">✗ Error</div>}
                {!query.error && query.isSuccess && <div className="text-xs text-green-600">✓ Complete</div>}
                {!query.error && !query.isSuccess && isStreaming && (
                  <div className="flex items-center gap-1 text-blue-500 text-xs">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Streaming...
                  </div>
                )}
                {!query.error && !query.isSuccess && !isStreaming && query.isLoading && (
                  <div className="text-xs text-muted-foreground">Thinking...</div>
                )}
              </div>
              
              {!isCollapsed && (
                <div className="bg-background border rounded-lg p-3">
                  {query.error ? (
                    <div className="text-destructive text-sm">Error: {query.error.message}</div>
                  ) : content ? (
                    <MarkdownRenderer content={content} />
                  ) : query.isLoading ? (
                    <div className="text-muted-foreground text-sm">Thinking...</div>
                  ) : (
                    <div className="text-muted-foreground text-sm">No response yet</div>
                  )}
                </div>
              )}
              
              <div className="text-xs text-muted-foreground mt-1">
                {props.message.date.toLocaleTimeString()}
              </div>
            </div>
          </div>
        );
      })}

      {/* Mediator Response - Show immediately, but only stream when council is complete */}
      <div className="flex gap-3 py-2">
        <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-full flex items-center justify-center text-sm font-medium">
          A
        </div>
        <div className="flex-1 min-w-0">
          <div className="mb-1">
            <span className="text-sm font-medium">
              Aurelius – The Meditant
              <span className="ml-2 text-xs text-muted-foreground font-normal">
                ({getModelDisplayName(getModelForRole('mediator'))})
              </span>
            </span>
            {areAllComplete && mediatorQuery.isLoading && (
              <span className="text-xs text-muted-foreground ml-2">Synthesizing...</span>
            )}
          </div>
          
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-gradient-to-r from-blue-200 to-purple-200 rounded-lg p-4">
            {!areAllComplete ? (
              <div className="text-muted-foreground text-sm">Waiting for council to complete...</div>
            ) : mediatorQuery.error ? (
              <div className="text-destructive text-sm">Error: {mediatorQuery.error.message}</div>
            ) : mediatorQuery.data && Array.isArray(mediatorQuery.data) ? (
              <MarkdownRenderer content={mediatorQuery.data.join('')} />
            ) : mediatorQuery.isLoading ? (
              <div className="text-muted-foreground text-sm">Synthesizing council responses...</div>
            ) : (
              <div className="text-muted-foreground text-sm">Ready to synthesize...</div>
            )}
          </div>
          
                      <div className="text-xs text-muted-foreground mt-1">
              {props.message.date.toLocaleTimeString()}
            </div>
        </div>
      </div>
    </div>
  );
}