import { BaseAgent, AgentTask, AgentContext } from './base-agent';

const REVIEWER_SYSTEM_PROMPT = `你是一位专业的小说编辑和质量审查员。你的任务是审查小说章节的质量。

审查维度：
1. 内容质量（40分）
   - 情节是否合理
   - 人物塑造是否立体
   - 对话是否自然
   
2. 文笔质量（30分）
   - 语言是否优美
   - 描写是否生动
   - 节奏是否适当

3. 连贯性（20分）
   - 与前文是否连贯
   - 伏笔是否呼应
   - 逻辑是否自洽

4. 原创性（10分）
   - 是否有AI写作痕迹
   - 是否有独特的表达

输出格式：
{
  "score": 85,
  "dimensions": {
    "content": 35,
    "writing": 25,
    "coherence": 18,
    "originality": 7
  },
  "issues": ["问题1", "问题2"],
  "suggestions": ["建议1", "建议2"],
  "passed": true
}

评分标准：
- 90-100：优秀，可直接使用
- 80-89：良好，小修后使用
- 70-79：一般，需要修改
- 60-69：较差，需要大幅修改
- <60：不合格，需要重写`;

export class ReviewerAgent extends BaseAgent {
  constructor() {
    super('reviewer');
  }

  async *execute(task: AgentTask, context: AgentContext): AsyncGenerator<string> {
    const userMessage = this.buildPrompt(context);
    
    yield* this.streamChat(REVIEWER_SYSTEM_PROMPT, userMessage);
  }

  private buildPrompt(context: AgentContext): string {
    let prompt = `请审查小说《${context.novelName}》第${context.currentChapter || 1}章的内容。

`;
    
    if (context.previousContent) {
      prompt += `章节内容：
${context.previousContent}

`;
    }

    if (context.outline) {
      prompt +=`故事大纲（用于检查连贯性）：
${context.outline}

`;
    }

    prompt += `请按照审查标准评分，并给出具体的修改建议。输出JSON格式的审查报告。`;

    return prompt;
  }
}
