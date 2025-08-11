"use client";

// Simple in-memory conversation store
// In a real app, this would be persisted to a database

interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  member?: string; // For assistant messages from council members
}

interface ConversationHistory {
  conversationId: string;
  messages: Array<ConversationMessage>;
  createdAt: Date;
  updatedAt: Date;
}

class ConversationStore {
  private conversations = new Map<string, ConversationHistory>();

  // Get conversation history by ID
  getConversation(conversationId: string): ConversationHistory | null {
    return this.conversations.get(conversationId) || null;
  }

  // Get messages for a conversation (for API context)
  getMessages(conversationId: string): Array<ConversationMessage> {
    const conversation = this.conversations.get(conversationId);
    return conversation?.messages || [];
  }

  // Add a user message to the conversation
  addUserMessage(conversationId: string, messageId: string, content: string): void {
    const now = new Date();
    const message: ConversationMessage = {
      id: messageId,
      role: 'user',
      content,
      timestamp: now,
    };

    const existing = this.conversations.get(conversationId);
    if (existing) {
      existing.messages.push(message);
      existing.updatedAt = now;
    } else {
      this.conversations.set(conversationId, {
        conversationId,
        messages: [message],
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  // Add an assistant message to the conversation
  addAssistantMessage(
    conversationId: string, 
    messageId: string, 
    content: string, 
    member?: string
  ): void {
    const now = new Date();
    const message: ConversationMessage = {
      id: messageId,
      role: 'assistant',
      content,
      timestamp: now,
      member,
    };

    const existing = this.conversations.get(conversationId);
    if (existing) {
      existing.messages.push(message);
      existing.updatedAt = now;
    }
    // Note: We don't create a new conversation for assistant messages
    // They should only be added to existing conversations
  }

  // Get conversation context for API (last N messages)
  getContextMessages(conversationId: string, limit: number = 10): Array<{ role: 'user' | 'assistant'; content: string; }> {
    const messages = this.getMessages(conversationId);
    
    // Get the last N messages, excluding the current user message being processed
    // We exclude the last message if it's a user message (the current one being processed)
    let contextMessages = messages;
    if (messages.length > 0 && messages[messages.length - 1].role === 'user') {
      contextMessages = messages.slice(0, -1); // Exclude the last user message
    }
    
    const result = contextMessages.slice(-limit).map(msg => ({
      role: msg.role,
      content: msg.content,
    }));

    console.log(`Getting context for conversation ${conversationId}:`, {
      totalMessages: messages.length,
      contextMessages: result.length,
      context: result
    });

    return result;
  }

  // Clear conversation (for testing/debugging)
  clearConversation(conversationId: string): void {
    this.conversations.delete(conversationId);
  }

  // Get all conversation IDs (for debugging)
  getAllConversationIds(): Array<string> {
    return Array.from(this.conversations.keys());
  }
}

// Export singleton instance
export const conversationStore = new ConversationStore();

export type { ConversationMessage, ConversationHistory };