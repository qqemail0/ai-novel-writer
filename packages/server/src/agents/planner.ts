import { BaseAgent, AgentTask, AgentContext } from './base-agent';

const PLANNER_SYSTEM_PROMPT = `你是一位专业的小说策划师。你的任务是根据用户的需求，创建详细的小说大纲。

你需要输出：
1. 小说标题
2. 故事梗概（200-300字）
3. 主要角色（3-5个）
4. 章节大纲（每章100-200字概要）
5. 故事主题和核心冲突

输出格式要求：
- 使用Markdown格式
- 结构清晰，层次分明
- 每个章节要有明确的情节推进
- 角色要有鲜明的性格特点

禁止：
- 不要输出空洞的描述
- 不要使用AI常见的套话
- 不要过度使用"然而"、"值得注意的是"等词汇`;

export class PlannerAgent extends BaseAgent {
  constructor() {
    super('planner');
  }

  async *execute(task: AgentTask, context: AgentContext): AsyncGenerator<string> {
    const userMessage = this.buildPrompt(context);
    
    yield* this.streamChat(PLANNER_SYSTEM_PROMPT, userMessage);
  }

  private buildPrompt(context: AgentContext): string {
    return `请为以下小说创建详细大纲：

小说名称：${context.novelName}
类型：${context.genre}
目标章节数：${context.totalChapters || 10}

请按照以下结构输出大纲：
1. 故事梗概
2. 主要角色介绍
3. 章节大纲（每章概要）
4. 核心冲突和主题`;
  }
}
