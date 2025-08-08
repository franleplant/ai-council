import type { CouncilMember } from '@/lib/config';

export interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  type: 'user-question' | 'council-response' | 'mediator-response';
  member?: CouncilMember;
  isLoading?: boolean;
  error?: string;
  isCollapsed?: boolean;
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
  messages: ChatMessage[];
  currentSession?: CouncilSession;
  isLoading: boolean;
  error?: string;
}