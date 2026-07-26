import { AgentManager, WorkflowEvent } from '../agents/manager';
import { AgentContext, AgentType } from '../agents/base-agent';
import { NovelFileManager } from '../services/file-manager';
import { EventEmitter } from 'events';

export interface WorkflowState {
  novelId: string;
  phase: 'idle' | 'planning' | 'writing' | 'reviewing' | 'revising' | 'complete';
  currentAgent: AgentType | null;
  progress: number;
  qualityScore: number | null;
  history: WorkflowStep[];
  isPaused: boolean;
}

export interface WorkflowStep {
  agent: AgentType;
  action: string;
  status: 'running' | 'completed' | 'failed';
  timestamp: string;
  duration?: number;
}

export class WorkflowEngine extends EventEmitter {
  private agentManager: AgentManager;
  private fileManager: NovelFileManager;
  private states: Map<string, WorkflowState> = new Map();

  constructor(agentManager: AgentManager, fileManager: NovelFileManager) {
    super();
    this.agentManager = agentManager;
    this.fileManager = fileManager;
  }

  getState(novelId: string): WorkflowState {
    return this.states.get(novelId) || this.createInitialState(novelId);
  }

  private createInitialState(novelId: string): WorkflowState {
    const state: WorkflowState = {
      novelId,
      phase: 'idle',
      currentAgent: null,
      progress: 0,
      qualityScore: null,
      history: [],
      isPaused: false,
    };
    this.states.set(novelId, state);
    return state;
  }

  async *executeWorkflow(
    novelId: string,
    context: AgentContext
  ): AsyncGenerator<WorkflowEvent> {
    const state = this.getState(novelId);
    
    // 阶段1: 规划
    yield* this.executePhase(state, 'planning', 'planner', context);

    // 阶段2: 写作
    yield* this.executePhase(state, 'writing', 'writer', context);

    // 阶段3: 审查
    yield* this.executePhase(state, 'reviewing', 'reviewer', context);

    // 阶段4: 根据审查结果决定是否需要修改
    if (state.qualityScore && state.qualityScore < 70) {
      // 质量不合格，进行编辑
      yield* this.executePhase(state, 'revising', 'editor', context);
      
      // 重新审查
      yield* this.executePhase(state, 'reviewing', 'reviewer', context);
    }

    // 完成
    state.phase = 'complete';
    state.progress = 100;
    this.emit('workflow_complete', { novelId });

    yield {
      type: 'workflow_complete',
      data: {
        novelId,
        qualityScore: state.qualityScore,
      },
    };
  }

  private async *executePhase(
    state: WorkflowState,
    phase: WorkflowState['phase'],
    agentType: AgentType,
    context: AgentContext
  ): AsyncGenerator<WorkflowEvent> {
    if (state.isPaused) {
      return;
    }

    state.phase = phase;
    state.currentAgent = agentType;

    const step: WorkflowStep = {
      agent: agentType,
      action: this.getActionName(agentType),
      status: 'running',
      timestamp: new Date().toISOString(),
    };
    state.history.push(step);

    yield {
      type: 'agent_start',
      agent: agentType,
      data: { phase, progress: state.progress },
    };

    try {
      const task = this.agentManager.createTask(agentType, {});
      let content = '';

      for await (const chunk of this.agentManager.executeTask(agentType, task, context)) {
        content += chunk;
        yield {
          type: 'agent_output',
          agent: agentType,
          content: chunk,
        };
      }

      step.status = 'completed';
      step.duration = Date.now() - new Date(step.timestamp).getTime();

      // 如果是审查阶段，解析质量分数
      if (agentType === 'reviewer') {
        state.qualityScore = this.parseQualityScore(content);
        yield {
          type: 'quality_report',
          data: {
            score: state.qualityScore,
            report: content,
          },
        };
      }

      // 更新进度
      state.progress = this.calculateProgress(state);

      yield {
        type: 'agent_complete',
        agent: agentType,
        data: { content, duration: step.duration },
      };
    } catch (error) {
      step.status = 'failed';
      yield {
        type: 'agent_error',
        agent: agentType,
        data: { error: String(error) },
      };
    }
  }

  private getActionName(agentType: AgentType): string {
    const names: Record<AgentType, string> = {
      planner: '生成写作计划',
      writer: '创作章节内容',
      reviewer: '审查内容质量',
      editor: '修改优化内容',
    };
    return names[agentType];
  }

  private calculateProgress(state: WorkflowState): number {
    const completedSteps = state.history.filter(s => s.status === 'completed').length;
    const totalSteps = 4;
    return Math.min(100, Math.round((completedSteps / totalSteps) * 100));
  }

  private parseQualityScore(reviewText: string): number {
    const match = reviewText.match(/总分[：:]\s*(\d+)/);
    return match ? parseInt(match[1]) : 75;
  }

  pauseWorkflow(novelId: string) {
    const state = this.getState(novelId);
    state.isPaused = true;
  }

  resumeWorkflow(novelId: string) {
    const state = this.getState(novelId);
    state.isPaused = false;
  }

  resetWorkflow(novelId: string) {
    this.states.delete(novelId);
  }
}
