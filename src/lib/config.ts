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

export type CouncilMember = 'analytical' | 'creative' | 'practical';
export type ModelRole = CouncilMember | 'mediator';