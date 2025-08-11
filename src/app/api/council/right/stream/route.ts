import { NextRequest } from 'next/server';
import { openRouterClient } from '@/lib/openrouter';
import { getCouncilPrompt } from '@/lib/prompts';

export async function POST(request: NextRequest) {
  try {
    const { question, conversationHistory = [] } = await request.json();

    if (!question || typeof question !== 'string') {
      return new Response('Question is required and must be a string', { status: 400 });
    }

    const model = openRouterClient.getModelForRole('right');
    const systemPrompt = getCouncilPrompt('right');

    // Build messages array with conversation history + current question
    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory, // Previous conversation context
      { role: 'user', content: question }
    ];

    // Debug logging
    console.log('Right council member API call:', {
      model,
      messageCount: messages.length,
      conversationHistoryLength: conversationHistory.length,
      question: question.slice(0, 50) + '...'
    });

    const stream = await openRouterClient.generateStreamResponse(model, messages, {
      temperature: 0.7,
      maxTokens: 1500
    });

    const encoder = new TextEncoder();
    
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          // Send initial metadata
          const metadata = JSON.stringify({
            type: 'metadata',
            member: 'practical',
            timestamp: new Date().toISOString()
          });
          controller.enqueue(encoder.encode(`data: ${metadata}\n\n`));

          // Stream content
          for await (const chunk of stream) {
            const data = JSON.stringify({
              type: 'content',
              content: chunk
            });
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }

          // Send completion signal
          const completion = JSON.stringify({
            type: 'complete'
          });
          controller.enqueue(encoder.encode(`data: ${completion}\n\n`));
          
          controller.close();
        } catch (error) {
          console.error('Right council streaming error:', error);
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          const errorData = JSON.stringify({
            type: 'error',
            error: errorMessage,
            details: error instanceof Error ? error.stack : undefined
          });
          controller.enqueue(encoder.encode(`data: ${errorData}\n\n`));
          controller.close();
        }
      }
    });

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Practical Streaming API Error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}