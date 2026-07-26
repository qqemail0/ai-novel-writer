import { OpenAI } from 'openai';

export interface QualityReport {
  overallScore: number;
  dimensions: {
    creativity: number;
    coherence: number;
    style: number;
    grammar: number;
    engagement: number;
  };
  issues: QualityIssue[];
  suggestions: string[];
}

export interface QualityIssue {
  type: 'ai_pattern' | 'repetition' | 'inconsistency' | 'style';
  description: string;
  severity: 'low' | 'medium' | 'high';
}

// AI写作模式检测规则（基于Show Me The Story和NeuroBook）
const AI_PATTERNS = [
  { pattern: /值得注意的是/g, name: '机械过渡词' },
  { pattern: /然而/g, name: '过度使用然而' },
  { pattern: /总之/g, name: '总结式过渡' },
  { pattern: /不仅.*而且/g, name: '递进句式' },
  { pattern: /一方面.*另一方面/g, name: '对比句式' },
  { pattern: /首先.*其次.*最后/g, name: '三段式结构' },
  { pattern: /与此同时/g, name: '同步过渡' },
  { pattern: /在这个.*时代/g, name: '时代描述' },
  { pattern: /不言而喻/g, name: '陈词滥调' },
  { pattern: /众所周知/g, name: '陈词滥调' },
];

export class QualityChecker {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    });
  }

  async checkQuality(content: string, context?: string): Promise<QualityReport> {
    // 1. 检测AI写作痕迹
    const aiIssues = this.detectAIPatterns(content);

    // 2. 调用AI进行深度审查
    const aiReview = await this.aiReview(content, context);

    // 3. 合并结果
    const allIssues = [...aiIssues, ...aiReview.issues];

    return {
      overallScore: aiReview.score,
      dimensions: aiReview.dimensions,
      issues: allIssues,
      suggestions: aiReview.suggestions,
    };
  }

  private detectAIPatterns(content: string): QualityIssue[] {
    const issues: QualityIssue[] = [];

    for (const { pattern, name } of AI_PATTERNS) {
      const matches = content.match(pattern);
      if (matches && matches.length > 2) {
        issues.push({
          type: 'ai_pattern',
          description: `检测到AI写作模式: ${name} (出现${matches.length}次)`,
          severity: matches.length > 5 ? 'high' : 'medium',
        });
      }
    }

    return issues;
  }

  private async aiReview(
    content: string,
    context?: string
  ): Promise<{
    score: number;
    dimensions: QualityReport['dimensions'];
    issues: QualityIssue[];
    suggestions: string[];
  }> {
    const prompt = `请审查以下小说内容的质量，按照以下维度评分（0-100）：
1. 创意性（creativity）
2. 连贯性（coherence）
3. 文笔风格（style）
4. 语法正确性（grammar）
5. 吸引力（engagement）

${context ? `背景信息：${context}\n\n` : ''}
内容：
${content}

请严格按照以下JSON格式输出：
{
  "score": 总分,
  "dimensions": {
    "creativity": 分数,
    "coherence": 分数,
    "style": 分数,
    "grammar": 分数,
    "engagement": 分数
  },
  "issues": [
    {"type": "类型", "description": "描述", "severity": "low/medium/high"}
  ],
  "suggestions": ["建议1", "建议2"]
}`;

    const response = await this.client.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');

    return {
      score: result.score || 75,
      dimensions: result.dimensions || {
        creativity: 75,
        coherence: 75,
        style: 75,
        grammar: 75,
        engagement: 75,
      },
      issues: (result.issues || []).map((i: any) => ({
        type: i.type || 'style',
        description: i.description,
        severity: i.severity || 'low',
      })),
      suggestions: result.suggestions || [],
    };
  }
}
