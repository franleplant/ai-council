import type { CouncilMember } from '@/lib/config';

export interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
}

export interface CouncilResponse {
  member: CouncilMember;
  content: string;
  timestamp: Date;
  isLoading?: boolean;
  error?: string;
}

export interface CouncilSession {
  id: string;
  question: string;
  councilResponses: CouncilResponse[];
  mediatorResponse?: {
    content: string;
    timestamp: Date;
    isLoading?: boolean;
    error?: string;
  };
  timestamp: Date;
  status: 'pending' | 'council-responding' | 'mediating' | 'completed' | 'error';
}

export interface ChatState {
  messages: Message[];
  currentSession?: CouncilSession;
  isLoading: boolean;
  error?: string;
}