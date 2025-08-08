"use client";

import { useState } from "react";
import { useCouncilMemberStream, useMediatorQuery } from "@/lib/hooks/use-council";
import MarkdownRenderer from "@/components/markdown-renderer";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight } from "lucide-react";

interface Message {
  id: string;
  text: string;
  date: Date;
  type: 'user';
}

export interface Props {
  message: Message;
}

export default function MessageAndReply({ message }: Props) {
  const [councilCollapsed, setCouncilCollapsed] = useState({
    analytical: true,
    creative: true,
    practical: true,
  });

  // Only user messages are stored - derive everything else from streaming
  if (message.type !== 'user') return null;

  const question = message.text;

  // Stream all council members for this user message
  const analyticalQuery = useCouncilMemberStream({
    member: 'analytical',
    question,
    enabled: true,
  });

  const creativeQuery = useCouncilMemberStream({
    member: 'creative',
    question,
    enabled: true,
  });

  const practicalQuery = useCouncilMemberStream({
    member: 'practical',
    question,
    enabled: true,
  });

  // Check if all council members are complete
  const areAllComplete = analyticalQuery.isSuccess && creativeQuery.isSuccess && practicalQuery.isSuccess;

  // Build council responses for mediator
  const councilResponses = areAllComplete ? [
    { member: 'analytical' as const, content: analyticalQuery.data?.join('') || '', timestamp: message.date },
    { member: 'creative' as const, content: creativeQuery.data?.join('') || '', timestamp: message.date },
    { member: 'practical' as const, content: practicalQuery.data?.join('') || '', timestamp: message.date },
  ] : [];

  // Stream mediator response when council is complete
  const mediatorQuery = useMediatorQuery({
    question,
    councilResponses,
    enabled: areAllComplete,
  });

  const councilMembers = [
    { id: 'analytical', query: analyticalQuery, name: 'Analytical Reasoner', avatar: 'A', color: 'bg-blue-500' },
    { id: 'creative', query: creativeQuery, name: 'Creative Synthesizer', avatar: 'C', color: 'bg-purple-500' },
    { id: 'practical', query: practicalQuery, name: 'Practical Problem Solver', avatar: 'P', color: 'bg-green-500' },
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
            <p className="text-sm">{message.text}</p>
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {message.date.toLocaleTimeString()}
          </div>
        </div>
      </div>

      {/* Council Responses - Show immediately, stream as they arrive */}
      {councilMembers.map(({ id, query, name, avatar, color }) => {
        const isCollapsed = councilCollapsed[id as keyof typeof councilCollapsed];
        const content = query.data ? query.data.join('') : '';
        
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
                </Button>
                {query.isLoading && <div className="text-xs text-muted-foreground">Thinking...</div>}
                {query.isSuccess && <div className="text-xs text-green-600">✓ Complete</div>}
                {query.error && <div className="text-xs text-red-600">✗ Error</div>}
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
                {message.date.toLocaleTimeString()}
              </div>
            </div>
          </div>
        );
      })}

      {/* Mediator Response - Show immediately, but only stream when council is complete */}
      <div className="flex gap-3 py-2">
        <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-full flex items-center justify-center text-sm font-medium">
          M
        </div>
        <div className="flex-1 min-w-0">
          <div className="mb-1">
            <span className="text-sm font-medium">Mediator Response</span>
            {mediatorQuery.isLoading && <span className="text-xs text-muted-foreground ml-2">Synthesizing...</span>}
          </div>
          
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-gradient-to-r from-blue-200 to-purple-200 rounded-lg p-4">
            {mediatorQuery.error ? (
              <div className="text-destructive text-sm">Error: {mediatorQuery.error.message}</div>
            ) : mediatorQuery.data ? (
              <MarkdownRenderer content={mediatorQuery.data.join('')} />
            ) : areAllComplete && mediatorQuery.isLoading ? (
              <div className="text-muted-foreground text-sm">Synthesizing council responses...</div>
            ) : areAllComplete ? (
              <div className="text-muted-foreground text-sm">Ready to synthesize...</div>
            ) : (
              <div className="text-muted-foreground text-sm">Waiting for council to complete...</div>
            )}
          </div>
          
          <div className="text-xs text-muted-foreground mt-1">
            {message.date.toLocaleTimeString()}
          </div>
        </div>
      </div>
    </div>
  );
}