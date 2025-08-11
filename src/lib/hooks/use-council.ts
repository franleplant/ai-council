"use client";

import { useMutation, useQuery, useQueryClient, experimental_streamedQuery as streamedQuery } from "@tanstack/react-query";
import type { CouncilResponse } from "@/types";
import type { CouncilMember } from "@/lib/config";

interface IndividualCouncilResponse {
  success: boolean;
  member: CouncilMember;
  content: string;
  timestamp: string;
  error?: string;
  details?: string;
}

interface StreamData {
  type: 'metadata' | 'content' | 'complete' | 'error';
  member?: CouncilMember;
  content?: string;
  timestamp?: string;
  error?: string;
}

async function askCouncilMember(member: CouncilMember, question: string): Promise<CouncilResponse> {
  const response = await fetch(`/api/council/${member}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
  }

  const data: IndividualCouncilResponse = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || "Failed to get council response");
  }

  return {
    member: data.member,
    content: data.content,
    timestamp: new Date(data.timestamp),
  };
}

async function* streamCouncilMember(member: CouncilMember, question: string): AsyncGenerator<{
  type: 'start' | 'content' | 'complete' | 'error';
  content?: string;
  timestamp?: Date;
  error?: string;
}> {
  try {
    const response = await fetch(`/api/council/${member}/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data: StreamData = JSON.parse(line.slice(6));
            
            switch (data.type) {
              case 'metadata':
                yield { 
                  type: 'start', 
                  timestamp: data.timestamp ? new Date(data.timestamp) : new Date() 
                };
                break;
              case 'content':
                yield { 
                  type: 'content', 
                  content: data.content 
                };
                break;
              case 'complete':
                yield { type: 'complete' };
                return;
              case 'error':
                yield { 
                  type: 'error', 
                  error: data.error || 'Unknown streaming error' 
                };
                return;
            }
          } catch (e) {
            console.error('Error parsing streaming data:', e);
          }
        }
      }
    }
  } catch (error) {
    yield { 
      type: 'error', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

export function useCouncilMemberQuery(member: CouncilMember) {
  return useMutation({
    mutationFn: (question: string) => askCouncilMember(member, question),
    onError: (error) => {
      console.error(`${member} council query error:`, error);
    },
  });
}

// Create an async iterable that streams data from the council member
async function* streamCouncilMemberData({
  member,
  question,
  conversationId,
  conversationHistory = [],
  signal
}: {
  member: CouncilMember;
  question: string;
  conversationId?: string;
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string; }>;
  signal?: AbortSignal;
}): AsyncIterable<string> {
  const response = await fetch(`/api/council/${member}/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ 
      question, 
      conversationId, 
      conversationHistory 
    }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('No response body');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const jsonString = line.slice(6);
            console.log('Parsing streaming line:', { line, jsonString });
            
            if (!jsonString.trim()) {
              console.log('Empty JSON string, skipping');
              continue;
            }
            
            const data: StreamData = JSON.parse(jsonString);
            console.log('Parsed streaming data:', { data, type: data?.type });
            
            if (!data || typeof data !== 'object') {
              console.error('Invalid data object:', data);
              continue;
            }
            
            switch (data.type) {
              case 'content':
                if (data.content) {
                  yield data.content;
                }
                break;
              case 'complete':
                return; // End the stream
              case 'error':
                const errorMessage = data.error || 'Unknown streaming error';
                console.error('Council member streaming error received:', { data, errorMessage });
                throw new Error(errorMessage);
              default:
                console.log('Unknown data type:', data.type);
            }
          } catch (e) {
            console.error('Error parsing streaming data:', { 
              error: e, 
              line, 
              jsonString: line.slice(6),
              member 
            });
            // Don't throw here - continue processing other lines
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export function useCouncilMemberStream({
  member,
  question,
  conversationId,
  previousMessages = [],
  enabled = false
}: {
  member: CouncilMember;
  question: string;
  conversationId?: string;
  previousMessages?: Array<{ id: string; text: string; date: Date; type: 'user'; }>;
  enabled?: boolean;
}) {
  const queryClient = useQueryClient();
  
  // Build conversation history from previous messages and ONLY this member's cached responses
  const conversationHistory: Array<{ role: 'user' | 'assistant'; content: string; }> = [];
  
  for (const prevMessage of previousMessages) {
    // Add the user message
    conversationHistory.push({
      role: 'user',
      content: prevMessage.text
    });
    
    // Add ONLY this member's cached response for this previous message
    const queryKey = ['council-stream', member, prevMessage.text, conversationId];
    const cachedData = queryClient.getQueryData(queryKey) as Array<string> | undefined;
    if (cachedData && cachedData.length > 0) {
      const assistantContent = cachedData.join('');
      conversationHistory.push({
        role: 'assistant',
        content: assistantContent
      });
      console.log(`Added ${member} history:`, { 
        queryKey, 
        contentLength: assistantContent.length,
        preview: assistantContent.slice(0, 100) + '...'
      });
    }
  }
  
  if (conversationHistory.length > 0) {
    console.log(`${member} conversation history:`, {
      member,
      historyLength: conversationHistory.length,
      conversationHistory: conversationHistory.map(msg => ({
        role: msg.role,
        contentLength: msg.content.length,
        preview: msg.content.slice(0, 50) + '...'
      }))
    });
  }

  return useQuery({
    queryKey: ['council-stream', member, question, conversationId],
    queryFn: streamedQuery({
      queryFn: ({ signal }) => streamCouncilMemberData({ 
        member, 
        question, 
        conversationId, 
        conversationHistory, 
        signal 
      }),
    }),
    enabled,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    staleTime: Infinity,
  });
}

// Create an async iterable that streams data from the mediator
async function* streamMediatorData({
  question,
  councilResponses,
  signal
}: {
  question: string;
  councilResponses: CouncilResponse[];
  signal?: AbortSignal;
}): AsyncIterable<string> {
  const response = await fetch("/api/mediator/stream", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question, councilResponses }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('No response body');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data: StreamData = JSON.parse(line.slice(6));
            
            switch (data.type) {
              case 'content':
                if (data.content) {
                  yield data.content;
                }
                break;
              case 'complete':
                return; // End the stream
              case 'error':
                throw new Error(data.error || 'Unknown streaming error');
            }
          } catch (e) {
            console.error('Error parsing mediator streaming data:', e);
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export function useMediatorQuery({
  question,
  councilResponses,
  enabled = false
}: {
  question: string;
  councilResponses: CouncilResponse[];
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: ['mediator-stream', question],
    queryFn: streamedQuery({
      queryFn: ({ signal }) => streamMediatorData({ question, councilResponses, signal }),
    }),
    enabled: enabled && !!question && councilResponses.length === 3,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    staleTime: Infinity,
  });
}

export { streamCouncilMember };