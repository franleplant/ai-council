import { NextRequest, NextResponse } from 'next/server';
import { openRouterClient } from '@/lib/openrouter';
import { getCouncilPrompt } from '@/lib/prompts';

export async function POST(request: NextRequest) {
  try {
    const { question } = await request.json();

    if (!question || typeof question !== 'string') {
      return NextResponse.json(
        { error: 'Question is required and must be a string' },
        { status: 400 }
      );
    }

    const model = openRouterClient.getModelForRole('creative');
    const systemPrompt = getCouncilPrompt('creative');
    
    const response = await openRouterClient.generateResponse(model, [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: question }
    ], {
      temperature: 0.9,
      maxTokens: 1500
    });

    return NextResponse.json({
      success: true,
      member: 'creative',
      content: response,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Creative Council API Error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        member: 'creative',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}