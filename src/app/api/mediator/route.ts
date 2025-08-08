import { NextRequest, NextResponse } from 'next/server';
import { openRouterClient } from '@/lib/openrouter';
import { getMediatorPrompt, formatMediatorInput } from '@/lib/prompts';

export async function POST(request: NextRequest) {
  try {
    const { question, councilResponses } = await request.json();

    if (!question || typeof question !== 'string') {
      return NextResponse.json(
        { error: 'Question is required and must be a string' },
        { status: 400 }
      );
    }

    if (!councilResponses || !Array.isArray(councilResponses) || councilResponses.length !== 3) {
      return NextResponse.json(
        { error: 'Council responses are required and must be an array of 3 responses' },
        { status: 400 }
      );
    }

    // Extract responses by member type
    const analyticalResponse = councilResponses.find(r => r.member === 'analytical')?.content || '';
    const creativeResponse = councilResponses.find(r => r.member === 'creative')?.content || '';
    const practicalResponse = councilResponses.find(r => r.member === 'practical')?.content || '';

    if (!analyticalResponse || !creativeResponse || !practicalResponse) {
      return NextResponse.json(
        { error: 'All three council member responses are required' },
        { status: 400 }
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

    const mediatorResponse = await openRouterClient.generateResponse(model, [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], {
      temperature: 0.6,
      maxTokens: 2500
    });

    return NextResponse.json({
      success: true,
      mediatorResponse: {
        content: mediatorResponse,
        timestamp: new Date().toISOString(),
      },
    });

  } catch (error) {
    console.error('Mediator API Error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}