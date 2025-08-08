import { NextRequest } from 'next/server';
import { openRouterClient } from '@/lib/openrouter';
import { getCouncilPrompt } from '@/lib/prompts';

export async function POST(request: NextRequest) {
  try {
    const { question } = await request.json();

    if (!question || typeof question !== 'string') {
      return new Response('Question is required and must be a string', { status: 400 });
    }

    const model = openRouterClient.getModelForRole('analytical');
    const systemPrompt = getCouncilPrompt('analytical');

    const stream = await openRouterClient.generateStreamResponse(model, [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: question }
    ], {
      temperature: 0.3,
      maxTokens: 1500
    });

    const encoder = new TextEncoder();
    
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          // Send initial metadata
          const metadata = JSON.stringify({
            type: 'metadata',
            member: 'analytical',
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
          const errorData = JSON.stringify({
            type: 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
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
    console.error('Analytical Streaming API Error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}