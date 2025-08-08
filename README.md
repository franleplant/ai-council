# Council AI

A ChatGPT-like application that leverages a council of 3 different AI models to provide comprehensive perspectives on any question, synthesized by a mediator into balanced recommendations.

## Architecture

### Council Members
- **Analytical Reasoner** (DeepSeek R1): Provides logical, methodical, evidence-based analysis
- **Creative Synthesizer** (Qwen3 14B): Offers innovative, imaginative, holistic perspectives  
- **Practical Problem Solver** (Llama 3.3 8B): Delivers actionable, realistic, implementable solutions

### Mediator
- **Balanced Decision Maker** (DeepSeek V3): Synthesizes the three perspectives into unified recommendations

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS + shadcn/ui components
- **Data Fetching**: TanStack Query (React Query)
- **AI Models**: OpenRouter API with 4 different free models:

## Features

- **Multi-Perspective Analysis**: Each question gets analyzed from analytical, creative, and practical viewpoints
- **Intelligent Mediation**: A dedicated mediator synthesizes council responses into balanced recommendations
- **Real-time Updates**: Live loading states and error handling for each council member
- **Session History**: Track previous questions and responses
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Type Safety**: Full TypeScript implementation with strict typing

## Setup Instructions

1. **Clone and Install**
   ```bash
   git clone <repository-url>
   cd council
   npm install
   ```

2. **Environment Configuration**
   Create a `.env.local` file in the root directory:
   ```bash
   OPENROUTER_API_KEY=your_openrouter_api_key_here
   ```

3. **Get OpenRouter API Key**
   - Visit [OpenRouter.ai](https://openrouter.ai)
   - Sign up for an account
   - Generate an API key
   - Add it to your `.env.local` file

4. **Run Development Server**
   ```bash
   npm run dev
   ```

5. **Open Application**
   Navigate to [http://localhost:3000](http://localhost:3000)

## How It Works

1. **User Input**: Enter a question in the input field
2. **Council Consultation**: The question is simultaneously sent to all three council members
3. **Parallel Processing**: Each AI model processes the question according to their specialized prompts
4. **Response Collection**: All three perspectives are gathered
5. **Mediation**: The mediator analyzes all council responses and synthesizes them
6. **Final Output**: A comprehensive, balanced recommendation is presented

## Specialized Prompts

### Analytical Reasoner
- Focuses on logical frameworks and systematic reasoning
- Identifies assumptions, edge cases, and potential flaws
- Provides data-driven insights and quantitative analysis
- Structures responses with clear step-by-step reasoning

### Creative Synthesizer  
- Explores novel solutions and unconventional approaches
- Makes unexpected connections between disparate concepts
- Considers emotional, aesthetic, and intuitive dimensions
- Generates multiple creative alternatives

### Practical Problem Solver
- Emphasizes real-world feasibility and implementation
- Considers resource constraints and practical barriers
- Provides actionable steps and concrete outcomes
- Balances idealism with pragmatic realities

### Mediator
- Synthesizes all three perspectives into unified recommendations
- Identifies common themes and complementary insights
- Resolves conflicts between different viewpoints
- Provides structured final answers with next steps

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── council/route.ts      # Council members API endpoint
│   │   └── mediator/route.ts     # Mediator API endpoint
│   ├── layout.tsx                # Root layout with providers
│   └── page.tsx                  # Main application page
├── components/
│   ├── ui/                       # shadcn/ui components
│   ├── providers/
│   │   └── query-provider.tsx    # TanStack Query provider
│   ├── council-chat.tsx          # Main chat interface
│   ├── council-member-card.tsx   # Individual council member display
│   ├── mediator-card.tsx         # Mediator response display
│   └── question-input.tsx        # Question input component
├── lib/
│   ├── hooks/
│   │   └── use-council.ts        # Custom hooks for API calls
│   ├── config.ts                 # Model configuration
│   ├── openrouter.ts            # OpenRouter client
│   ├── prompts.ts               # Specialized prompts for each role
│   └── utils.ts                 # Utility functions
└── types/
    └── index.ts                 # TypeScript type definitions
```

## Development Notes

- All models are free tier from OpenRouter to keep costs minimal
- Each council member uses different temperature settings optimized for their role
- Error handling is implemented at both API and UI levels
- The application is fully responsive and accessible
- Session history is maintained in memory (can be extended to persistent storage)

## Future Enhancements

- [ ] Streaming responses for better UX
- [ ] Persistent session storage
- [ ] Export conversations to various formats
- [ ] Custom model selection
- [ ] Advanced filtering and search of conversation history
- [ ] Integration with additional AI providers