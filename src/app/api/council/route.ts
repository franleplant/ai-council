import { NextRequest, NextResponse } from 'next/server';
import { openRouterClient } from '@/lib/openrouter';
import { getCouncilPrompt } from '@/lib/prompts';
import type { CouncilMember } from '@/lib/config';

export async function POST(request: NextRequest) {
  try {
    const { question } = await request.json();

    if (!question || typeof question !== 'string') {
      return NextResponse.json(
        { error: 'Question is required and must be a string' },
        { status: 400 }
      );
    }

    // Generate responses from all three council members in parallel
    const councilMembers: CouncilMember[] = ['analytical', 'creative', 'practical'];
    
    const councilPromises = councilMembers.map(async (member) => {
      try {
        const model = openRouterClient.getModelForRole(member);
        const systemPrompt = getCouncilPrompt(member);
        
        const response = await openRouterClient.generateResponse(model, [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: question }
        ], {
          temperature: member === 'creative' ? 0.9 : member === 'analytical' ? 0.3 : 0.7,
          maxTokens: 1500
        });

        return {
          member,
          content: response,
          timestamp: new Date().toISOString(),
        };
      } catch (error) {
        console.error(`Error from ${member} council member:`, error);
        return {
          member,
          content: '',
          timestamp: new Date().toISOString(),
          error: error instanceof Error ? error.message : 'Unknown error occurred',
        };
      }
    });

    const councilResponses = await Promise.all(councilPromises);

    return NextResponse.json({
      success: true,
      councilResponses,
    });

  } catch (error) {
    console.error('Council API Error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}