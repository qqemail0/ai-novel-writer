import { BaseAgent, AgentTask, AgentContext } from './base-agent';

const WRITER_SYSTEM_PROMPT = `你是一位专业的小说作家。你的任务是根据大纲创作高质量的小说章节。

写作要求：
1. 场景描写生动，让读者身临其境
2. 对话自然流畅，符合角色性格
3. 情节推进紧凑，不拖沓
4. 避免AI常见的写作模式：
   - 不要过度使用"然而"、"值得注意的是"
   - 不要每段都以人物名字开头
   - 不要使用机械式的过渡词
   - 不要写空洞的心理描写
5. 保持与前文的连贯性
6. 字数控制在2000-3000字

风格要求：
- 文笔优美但不矫揉造作
- 节奏感强，张弛有度
- 细节丰富但不冗余
- 情感真挚但不煽情`;

export class WriterAgent extends BaseAgent {
  constructor() {
    super('writer');
  }

  async *execute(task: AgentTask, context: AgentContext): AsyncGenerator<string> {
    const userMessage = this.buildPrompt(context);
    
    yield* this.streamChat(WRITER_SYSTEM_PROMPT, userMessage);
  }

  private buildPrompt(context: AgentContext): string {
    let prompt = `请为小说《${context.novelName}》创作第${context.currentChapter || 1}章。

类型：${context.genre}

`;
    
    if (context.outline) {
      prompt += `故事大纲：
${context.outline}

`;
    }

    if (context.previousContent) {
      prompt += `前一章内容（用于保持连贯性）：
${context.previousContent.substring(context.previousContent.length - 500)}

`;
    }

    prompt += `请创作这一章节的内容，要求：
1. 保持与前文的连贯性
2. 按照大纲推进情节
3. 字数2000-3000字
4. 避免AI写作痕迹`;

    return prompt;
  }
}
