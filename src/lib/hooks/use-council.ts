"use client";

import { useMutation, useQuery, experimental_streamedQuery as streamedQuery } from "@tanstack/react-query";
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

interface MediatorApiResponse {
  success: boolean;
  mediatorResponse: {
    content: string;
    timestamp: string;
  };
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

async function askMediator(question: string, councilResponses: CouncilResponse[]): Promise<{
  content: string;
  timestamp: Date;
}> {
  const response = await fetch("/api/mediator", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question, councilResponses }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
  }

  const data: MediatorApiResponse = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || "Failed to get mediator response");
  }

  return {
    content: data.mediatorResponse.content,
    timestamp: new Date(data.mediatorResponse.timestamp),
  };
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
  signal
}: {
  member: CouncilMember;
  question: string;
  signal?: AbortSignal;
}): AsyncIterable<string> {
  const response = await fetch(`/api/council/${member}/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question }),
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
            console.error('Error parsing streaming data:', e);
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
  enabled = false
}: {
  member: CouncilMember;
  question: string;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: ['council-stream', member, question],
    queryFn: streamedQuery({
      queryFn: ({ signal }) => streamCouncilMemberData({ member, question, signal }),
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
    queryKey: ['mediator-stream', question, councilResponses],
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