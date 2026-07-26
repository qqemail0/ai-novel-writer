import OpenAI from 'openai';

export type AgentType = 'planner' | 'writer' | 'reviewer' | 'editor';

export interface AgentTask {
  id: string;
  type: AgentType;
  status: 'pending' | 'running' | 'completed' | 'failed';
  input: any;
  output?: any;
  error?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface AgentContext {
  novelId: string;
  novelName: string;
  genre: string;
  currentChapter?: number;
  totalChapters?: number;
  outline?: string;
  previousContent?: string;
}

export abstract class BaseAgent {
  protected client: OpenAI;
  protected model: string;
  type: AgentType;

  constructor(type: AgentType, model: string = 'gpt-4o') {
    this.type = type;
    this.model = model;
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    });
  }

  abstract execute(task: AgentTask, context: AgentContext): AsyncGenerator<string>;

  protected async *streamChat(
    systemPrompt: string,
    userMessage: string
  ): AsyncGenerator<string> {
    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        yield content;
      }
    }
  }
}
