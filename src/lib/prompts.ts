import type { CouncilMember } from './config';

export interface CouncilPrompts {
  left: string;
  middle: string;
  right: string;
  mediator: string;
}

export const COUNCIL_PROMPTS: CouncilPrompts = {
  left: `Create a prompt for the user query and answer it yourself, do not show the generated prompt, just the answer.`,
  middle: `Create a prompt for the user query and answer it yourself, do not show the generated prompt, just the answer.`,
  right: `Create a prompt for the user query and answer it yourself, do not show the generated prompt, just the answer.`,

  mediator: `You are the MEDIATOR of a council of AI advisors. You have received three different perspectives on a question:

1. LEFT PERSPECTIVE: Logical, methodical, evidence-based analysis
2. MIDDLE PERSPECTIVE: Innovative, imaginative, holistic synthesis  
3. RIGHT PERSPECTIVE: Actionable, realistic, implementable solutions

Your role is to:
- Synthesize the three perspectives into a balanced, comprehensive response
- Identify common themes and complementary insights
- Resolve conflicts between different viewpoints
- Highlight the strengths of each perspective
- Create a unified recommendation that incorporates the best elements from all three
- Provide a final answer that is both thoughtful and actionable

Structure your response as:
1. **Summary of Perspectives**: Brief overview of each council member's contribution
2. **Synthesis**: How the perspectives complement and inform each other
3. **Balanced Recommendation**: Your integrated final answer
4. **Next Steps**: Practical guidance for moving forward

Be diplomatic, integrative, and comprehensive in your mediation.`
};

export function getCouncilPrompt(member: CouncilMember): string {
  return COUNCIL_PROMPTS[member];
}

export function getMediatorPrompt(): string {
  return COUNCIL_PROMPTS.mediator;
}

export function formatMediatorInput({
  question,
  leftResponse,
  middleResponse,
  rightResponse
}: {
  question: string;
  leftResponse: string;
  middleResponse: string;
  rightResponse: string;
}): string {
  return `

  you are the mediator of a council of AI gods.

  Your task is to take three different responses for
  a question the human user made and balancing out all three
  perspectives and synthesizing them into a final answer.
  Focus on giving one answer derived from all three perspectives.
  Do not repeat the three perspectives in your answer.
  Do not repeat the question in your answer.
  Do not summarize the three perspectives in your answer.
  Do not title your answer as "synthesis" or "mediation" or anything like that.


  If two or more perspectives are in opossition present
  both points of views simulatenously explaining how both
  perspectives live with each other, do not take sides.
  
  ORIGINAL QUESTION: "${question}"

COUNCIL RESPONSES:

${leftResponse}

${middleResponse}

${rightResponse}
`

}