import { BaseAgent, AgentType, AgentTask, AgentContext } from './base-agent';
import { PlannerAgent } from './planner';
import { WriterAgent } from './writer';
import { ReviewerAgent } from './reviewer';
import { EditorAgent } from './editor';

export interface WorkflowEvent {
  type: 'agent_start' | 'agent_output' | 'agent_complete' | 'workflow_complete' | 'quality_report';
  agent?: AgentType;
  content?: string;
  data?: any;
}

export class AgentManager {
  private agents: Map<AgentType, BaseAgent>;
  private activeTasks: Map<string, AgentTask>;

  constructor() {
    this.agents = new Map();
    this.agents.set('planner', new PlannerAgent());
    this.agents.set('writer', new WriterAgent());
    this.agents.set('reviewer', new ReviewerAgent());
    this.agents.set('editor', new EditorAgent());
    this.activeTasks = new Map();
  }

  async *executeWorkflow(context: AgentContext): AsyncGenerator<WorkflowEvent> {
    // 阶段1: 规划
    yield { type: 'agent_start', agent: 'planner' };
    const plannerTask = this.createTask('planner', {});
    const plannerOutput = await this.executeAgent('planner', plannerTask, context);
    yield { type: 'agent_complete', agent: 'planner', content: plannerOutput };

    // 更新上下文中的大纲
    const updatedContext = { ...context, outline: plannerOutput };

    // 阶段2: 写作
    yield { type: 'agent_start', agent: 'writer' };
    const writerTask = this.createTask('writer', {});
    let writerOutput = '';
    for await (const chunk of this.streamAgent('writer', writerTask, updatedContext)) {
      writerOutput += chunk;
      yield { type: 'agent_output', agent: 'writer', content: chunk };
    }
    yield { type: 'agent_complete', agent: 'writer', content: writerOutput };

    // 阶段3: 审查
    yield { type: 'agent_start', agent: 'reviewer' };
    const reviewContext = { ...updatedContext, previousContent: writerOutput };
    const reviewerTask = this.createTask('reviewer', {});
    const reviewerOutput = await this.executeAgent('reviewer', reviewerTask, reviewContext);
    yield { type: 'quality_report', content: reviewerOutput };
    yield { type: 'agent_complete', agent: 'reviewer', content: reviewerOutput };

    // 解析质量分数
    const qualityScore = this.parseQualityScore(reviewerOutput);

    // 阶段4: 如果质量不合格，进行编辑
    if (qualityScore < 70) {
      yield { type: 'agent_start', agent: 'editor' };
      const editorContext = { ...reviewContext, previousContent: writerOutput };
      const editorTask = this.createTask('editor', {});
      const editorOutput = await this.executeAgent('editor', editorTask, editorContext);
      yield { type: 'agent_complete', agent: 'editor', content: editorOutput };
      
      // 使用编辑后的内容
      yield { type: 'workflow_complete', content: editorOutput, data: { qualityScore } };
    } else {
      yield { type: 'workflow_complete', content: writerOutput, data: { qualityScore } };
    }
  }

  private async executeAgent(
    type: AgentType,
    task: AgentTask,
    context: AgentContext
  ): Promise<string> {
    const agent = this.agents.get(type)!;
    let output = '';
    
    for await (const chunk of agent.execute(task, context)) {
      output += chunk;
    }
    
    return output;
  }

  private async *streamAgent(
    type: AgentType,
    task: AgentTask,
    context: AgentContext
  ): AsyncGenerator<string> {
    const agent = this.agents.get(type)!;
    yield* agent.execute(task, context);
  }

  private createTask(type: AgentType, input: any): AgentTask {
    const task: AgentTask = {
      id: crypto.randomUUID(),
      type,
      status: 'running',
      input,
      startedAt: new Date().toISOString(),
    };
    this.activeTasks.set(task.id, task);
    return task;
  }

  private parseQualityScore(reviewText: string): number {
    const scoreMatch = reviewText.match(/总分[：:]\s*(\d+)/);
    return scoreMatch ? parseInt(scoreMatch[1]) : 75;
  }
}
