import OpenAI from 'openai';
import { config, type CouncilMember, type ModelRole } from './config';

export class OpenRouterClient {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: config.openrouter.apiKey,
      baseURL: config.openrouter.baseUrl,
    });
  }

  async generateResponse(
    model: string,
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
    options?: {
      temperature?: number;
      maxTokens?: number;
      stream?: boolean;
    }
  ): Promise<string> {
    try {
      const response = await this.client.chat.completions.create({
        model,
        messages,
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 2000,
        stream: options?.stream ?? false,
      });

      if ('choices' in response && response.choices[0]?.message?.content) {
        return response.choices[0].message.content;
      }

      throw new Error('No response generated');
    } catch (error) {
      console.error('OpenRouter API Error:', error);
      throw new Error(`Failed to generate response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async generateStreamResponse(
    model: string,
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
    options?: {
      temperature?: number;
      maxTokens?: number;
    }
  ): Promise<AsyncIterable<string>> {
    try {
      const stream = await this.client.chat.completions.create({
        model,
        messages,
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 2000,
        stream: true,
      });

      return this.processStream(stream);
    } catch (error) {
      console.error('OpenRouter Streaming Error:', error);
      throw new Error(`Failed to generate streaming response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async* processStream(stream: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>): AsyncIterable<string> {
    for await (const chunk of stream) {
      const content = chunk.choices?.[0]?.delta?.content;
      if (content) {
        yield content;
      }
    }
  }

  getModelForRole(role: ModelRole): string {
    if (role === 'mediator') {
      return config.models.mediator;
    }
    
    const roleToIndex: Record<CouncilMember, number> = {
      analytical: 0,
      creative: 1,
      practical: 2,
    };
    
    return config.models.council[roleToIndex[role as CouncilMember]];
  }
}

export const openRouterClient = new OpenRouterClient();