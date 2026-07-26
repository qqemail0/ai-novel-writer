import { AgentManager, WorkflowEvent } from '../agents/manager';
import { AgentContext, AgentType } from '../agents/base-agent';
import { FileManager } from '../file-manager';
import { DB } from '../db';

export type WorkflowPhase = 'idle' | 'planning' | 'writing' | 'reviewing' | 'revising' | 'complete';

export interface WorkflowState {
  novelId: string;
  phase: WorkflowPhase;
  currentAgent: AgentType;
  progress: number;
  qualityScore?: number;
  history: WorkflowStep[];
  isPaused: boolean;
}

export interface WorkflowStep {
  agent: AgentType;
  action: string;
  status: 'running' | 'completed' | 'failed';
  timestamp: string;
}

export class WorkflowEngine {
  private agentManager: AgentManager;
  private fileManager: FileManager;
  private db: DB;
  private states: Map<string, WorkflowState> = new Map();

  constructor(db: DB) {
    this.db = db;
    this.agentManager = new AgentManager();
    this.fileManager = new FileManager();
  }

  getState(novelId: string): WorkflowState | undefined {
    return this.states.get(novelId);
  }

  async *executeWorkflow(
    novelId: string,
    novelName: string,
    genre: string,
    totalChapters: number = 10
  ): AsyncGenerator<WorkflowEvent> {
    // 初始化状态
    const state: WorkflowState = {
      novelId,
      phase: 'planning',
      currentAgent: 'planner',
      progress: 0,
      history: [],
      isPaused: false,
    };
    this.states.set(novelId, state);

    const context: AgentContext = {
      novelId,
      novelName,
      genre,
      totalChapters,
      currentChapter: 1,
    };

    // 执行Agent工作流
    for await (const event of this.agentManager.executeWorkflow(context)) {
      // 更新状态
      this.updateStateFromEvent(state, event);

      yield event;

      // 处理工作流完成事件
      if (event.type === 'workflow_complete') {
        state.phase = 'complete';
        state.progress = 100;

        // 保存章节内容到文件
        if (event.data?.content) {
          await this.fileManager.saveChapter(novelId, 1, event.data.content);
        }

        // 记录工作流历史
        this.db.addWorkflowHistory(
          novelId,
          'complete',
          'system',
          'workflow completed',
          0
        );
      }
    }
  }

  private updateStateFromEvent(state: WorkflowState, event: WorkflowEvent) {
    if (event.type === 'agent_start') {
      state.currentAgent = event.agent!;
      state.phase = this.getPhaseForAgent(event.agent!);
    }

    if (event.type === 'agent_complete') {
      const step: WorkflowStep = {
        agent: event.agent!,
        action: this.getActionForAgent(event.agent!),
        status: 'completed',
        timestamp: new Date().toISOString(),
      };
      state.history.push(step);
      state.progress = this.calculateProgress(state);
    }

    if (event.type === 'quality_report') {
      state.qualityScore = event.data?.score;
    }
  }

  private getPhaseForAgent(agent: AgentType): WorkflowPhase {
    const phaseMap: Record<AgentType, WorkflowPhase> = {
      planner: 'planning',
      writer: 'writing',
      reviewer: 'reviewing',
      editor: 'revising',
    };
    return phaseMap[agent];
  }

  private getActionForAgent(agent: AgentType): string {
    const actionMap: Record<AgentType, string> = {
      planner: '生成写作计划',
      writer: '创作章节内容',
      reviewer: '审查内容质量',
      editor: '修改优化内容',
    };
    return actionMap[agent];
  }

  private calculateProgress(state: WorkflowState): number {
    const completedSteps = state.history.filter(s => s.status === 'completed').length;
    return Math.min(100, Math.round((completedSteps / 4) * 100));
  }
}
