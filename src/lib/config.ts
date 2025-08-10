export const config = {
  openrouter: {
    apiKey: process.env.OPENROUTER_API_KEY!,
    baseUrl: 'https://openrouter.ai/api/v1',
  },
  models: {
    council: [
      `openai/gpt-oss-20b:free`,
      `qwen/qwen3-235b-a22b:free`,
      `deepseek/deepseek-chat-v3-0324:free`,
    ],
    mediator: 'google/gemini-2.0-flash-exp:free',
  },
} as const;

export type CouncilMember = 'left' | 'middle' | 'right';
export type ModelRole = CouncilMember | 'mediator';

// Helper function to get display name for models
export function getModelDisplayName(modelId: string): string {
  // Extract the model name and clean it up for display
  if (modelId.includes('openai/gpt-oss')) return 'GPT-OSS-20B';
  if (modelId.includes('qwen/qwen3-235b')) return 'Qwen3-235B';
  if (modelId.includes('deepseek/deepseek-chat-v3')) return 'DeepSeek-V3';
  if (modelId.includes('google/gemini-2.0-flash-exp')) return 'Gemini-2.0-Flash';
  
  // Fallback: extract provider/model from full ID
  const parts = modelId.split('/');
  if (parts.length >= 2) {
    const provider = parts[0];
    const model = parts[1].split(':')[0]; // Remove :free suffix
    return `${provider}/${model}`;
  }
  
  return modelId;
}

// Get model for a specific council member or mediator
export function getModelForRole(role: ModelRole): string {
  if (role === 'mediator') {
    return config.models.mediator;
  }
  
  const roleToIndex: Record<CouncilMember, number> = {
    left: 0,
    middle: 1,
    right: 2,
  };
  
  return config.models.council[roleToIndex[role as CouncilMember]];
}