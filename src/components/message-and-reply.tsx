"use client";

import { useState } from "react";
import { useCouncilMemberStream, useMediatorQuery } from "@/lib/hooks/use-council";
import MarkdownRenderer from "@/components/markdown-renderer";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { CouncilMember } from "@/lib/config";

interface Message {
  id: string;
  text: string;
  date: Date;
  type: 'user' | 'council' | 'mediator';
  member?: string;
}

export interface Props {
  message: Message;
}

export default function MessageAndReply({ message }: Props) {
  const [isCollapsed, setIsCollapsed] = useState(message.type === 'council');

  // Extract question from message ID for streaming queries
  const questionMatch = message.id.match(/-(.+)$/);
  const question = questionMatch ? questionMatch[1] : '';

  // Council member streaming - only for council messages
  const councilQuery = useCouncilMemberStream({
    member: message.member as CouncilMember,
    question,
    enabled: message.type === 'council' && !!question,
  });

  // Mediator streaming - only for mediator messages
  // For simplicity, we'll trigger mediator when we have a question
  // In a real implementation, you'd wait for council to complete
  const mediatorQuery = useMediatorQuery({
    question,
    councilResponses: [], // Simplified - would need actual council responses
    enabled: message.type === 'mediator' && !!question,
  });

  // Determine content based on message type
  let content = message.text;
  let isLoading = false;
  let error: string | undefined;

  if (message.type === 'council' && councilQuery) {
    content = councilQuery.data ? councilQuery.data.join('') : '';
    isLoading = councilQuery.isLoading;
    error = councilQuery.error?.message;
  } else if (message.type === 'mediator' && mediatorQuery) {
    content = mediatorQuery.data ? mediatorQuery.data.join('') : '';
    isLoading = mediatorQuery.isLoading;
    error = mediatorQuery.error?.message;
  }

  if (message.type === 'user') {
    return (
      <div className="flex gap-3 py-2">
        <div className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">
          U
        </div>
        <div className="flex-1 min-w-0">
          <div className="bg-muted rounded-lg p-3">
            <p className="text-sm">{content}</p>
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {message.date.toLocaleTimeString()}
          </div>
        </div>
      </div>
    );
  }

  if (message.type === 'council') {
    const memberConfig = {
      analytical: { name: 'Analytical Reasoner', avatar: 'A', color: 'bg-blue-500' },
      creative: { name: 'Creative Synthesizer', avatar: 'C', color: 'bg-purple-500' },
      practical: { name: 'Practical Problem Solver', avatar: 'P', color: 'bg-green-500' },
    }[message.member as string] || { name: 'Council', avatar: 'C', color: 'bg-gray-500' };

    return (
      <div className="flex gap-3 py-2">
        <div className={`flex-shrink-0 w-8 h-8 ${memberConfig.color} text-white rounded-full flex items-center justify-center text-sm font-medium`}>
          {memberConfig.avatar}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="h-auto p-1"
            >
              {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              <span className="text-sm font-medium">{memberConfig.name}</span>
            </Button>
            {isLoading && <div className="text-xs text-muted-foreground">Thinking...</div>}
          </div>
          
          {!isCollapsed && (
            <div className="bg-background border rounded-lg p-3">
              {error ? (
                <div className="text-destructive text-sm">Error: {error}</div>
              ) : content ? (
                <MarkdownRenderer content={content} />
              ) : isLoading ? (
                <div className="text-muted-foreground text-sm">Loading...</div>
              ) : (
                <div className="text-muted-foreground text-sm">No response yet</div>
              )}
            </div>
          )}
          
          <div className="text-xs text-muted-foreground mt-1">
            {message.date.toLocaleTimeString()}
          </div>
        </div>
      </div>
    );
  }

  if (message.type === 'mediator') {
    return (
      <div className="flex gap-3 py-2">
        <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-full flex items-center justify-center text-sm font-medium">
          M
        </div>
        <div className="flex-1 min-w-0">
          <div className="mb-1">
            <span className="text-sm font-medium">Mediator Response</span>
            {isLoading && <span className="text-xs text-muted-foreground ml-2">Synthesizing...</span>}
          </div>
          
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-gradient-to-r from-blue-200 to-purple-200 rounded-lg p-4">
            {error ? (
              <div className="text-destructive text-sm">Error: {error}</div>
            ) : content ? (
              <MarkdownRenderer content={content} />
            ) : isLoading ? (
              <div className="text-muted-foreground text-sm">Synthesizing council responses...</div>
            ) : (
              <div className="text-muted-foreground text-sm">Waiting for council to complete...</div>
            )}
          </div>
          
          <div className="text-xs text-muted-foreground mt-1">
            {message.date.toLocaleTimeString()}
          </div>
        </div>
      </div>
    );
  }

  return null;
}