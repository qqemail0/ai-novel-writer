import { BaseAgent, AgentTask, AgentContext } from './base-agent';

const EDITOR_SYSTEM_PROMPT = `你是一位专业的小说编辑。你的任务是根据审查反馈修改小说章节。

修改原则：
1. 保留原文的优点和风格
2. 针对性地解决审查指出的问题
3. 提升文字质量
4. 增强故事连贯性
5. 消除AI写作痕迹

修改技巧：
- 替换机械式过渡词
- 增加细节描写
- 优化对话
- 调整节奏
- 强化人物性格

输出要求：
- 输出完整的修改后章节
- 保持原有结构
- 字数与原文相近
- 不要添加审查报告，只输出修改后的内容`;

export class EditorAgent extends BaseAgent {
  constructor() {
    super('editor');
  }

  async *execute(task: AgentTask, context: AgentContext): AsyncGenerator<string> {
    const userMessage = this.buildPrompt(context);
    
    yield* this.streamChat(EDITOR_SYSTEM_PROMPT, userMessage);
  }

  private buildPrompt(context: AgentContext): string {
    let prompt = `请修改小说《${context.novelName}》第${context.currentChapter || 1}章。

`;
    
    if (context.previousContent) {
      prompt +=`原始章节内容：
${context.previousContent}

`;
    }

    if (context.outline) {
      prompt +=`审查反馈（需要解决的问题）：
${context.outline}

`;
    }

    prompt += `请根据审查反馈修改章节，输出完整的修改后内容。`;

    return prompt;
  }
}
