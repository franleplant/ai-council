import { NextRequest } from 'next/server';
import { openRouterClient } from '@/lib/openrouter';
import { getMediatorPrompt, formatMediatorInput } from '@/lib/prompts';

export async function POST(request: NextRequest) {
  try {
    const { question, councilResponses } = await request.json();

    if (!question || typeof question !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Question is required and must be a string' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!councilResponses || !Array.isArray(councilResponses) || councilResponses.length !== 3) {
      return new Response(
        JSON.stringify({ error: 'Council responses are required and must be an array of 3 responses' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Extract responses by member type
    const analyticalResponse = councilResponses.find(r => r.member === 'analytical')?.content || '';
    const creativeResponse = councilResponses.find(r => r.member === 'creative')?.content || '';
    const practicalResponse = councilResponses.find(r => r.member === 'practical')?.content || '';

    if (!analyticalResponse || !creativeResponse || !practicalResponse) {
      return new Response(
        JSON.stringify({ error: 'All three council member responses are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const model = openRouterClient.getModelForRole('mediator');
    const systemPrompt = getMediatorPrompt();
    const userPrompt = formatMediatorInput({
      question,
      analyticalResponse,
      creativeResponse,
      practicalResponse
    });

    // Create streaming response
    const stream = await openRouterClient.generateStreamResponse(model, [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], {
      temperature: 0.6,
      maxTokens: 2500
    });

    const encoder = new TextEncoder();

    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          // Send metadata first
          const metadataChunk = encoder.encode(`data: ${JSON.stringify({
            type: 'metadata',
            timestamp: new Date().toISOString(),
          })}\n\n`);
          controller.enqueue(metadataChunk);

          // Stream content chunks
          for await (const chunk of stream) {
            const contentChunk = encoder.encode(`data: ${JSON.stringify({
              type: 'content',
              content: chunk,
            })}\n\n`);
            controller.enqueue(contentChunk);
          }

          // Send completion signal
          const completeChunk = encoder.encode(`data: ${JSON.stringify({
            type: 'complete',
          })}\n\n`);
          controller.enqueue(completeChunk);

        } catch (error) {
          console.error('Mediator streaming error:', error);
          const errorChunk = encoder.encode(`data: ${JSON.stringify({
            type: 'error',
            error: error instanceof Error ? error.message : 'Unknown streaming error',
          })}\n\n`);
          controller.enqueue(errorChunk);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });

  } catch (error) {
    console.error('Mediator streaming API Error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}