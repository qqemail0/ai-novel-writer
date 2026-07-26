import { useState, useEffect } from 'react';
import { getWorkflowState } from './ChatPanel';

interface WorkflowPanelProps {
  novelId: string | null;
}

export function WorkflowPanel({ novelId }: WorkflowPanelProps) {
  const [workflowState, setWorkflowState] = useState(getWorkflowState());

  useEffect(() => {
    const handleUpdate = () => {
      setWorkflowState({...getWorkflowState()});
    };
    window.addEventListener('workflow-update', handleUpdate);
    return () => window.removeEventListener('workflow-update', handleUpdate);
  }, []);

  const { steps, phase, progress } = workflowState;

  // 只显示实际执行的步骤
  const executedSteps = steps.filter(s => s.status === 'completed' || s.status === 'running');

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-gray-700">
        <h2 className="text-lg font-bold">工作流状态</h2>
        <p className="text-sm text-gray-400 mt-1">
          {novelId ? '实时工作流' : '等待项目'}
        </p>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-6">
        {/* 进度条 */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-400">总进度</span>
            <span className="text-blue-400">{progress}%</span>
          </div>
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-blue-400 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* 当前阶段 */}
        <div className="bg-gray-800 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              phase === 'idle' ? 'bg-gray-700' :
              phase === 'complete' ? 'bg-green-600' :
              'bg-blue-600 animate-pulse'
            }`}>
              {getPhaseIcon(phase)}
            </div>
            <div>
              <div className="text-sm text-gray-400">当前阶段</div>
              <div className="font-medium">{getPhaseName(phase)}</div>
            </div>
          </div>
        </div>

        {/* 实际执行的步骤 */}
        {executedSteps.length > 0 && (
          <div>
            <div className="text-sm text-gray-400 mb-3">执行步骤</div>
            <div className="space-y-2">
              {executedSteps.map((step, index) => (
                <div
                  key={index}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                    step.status === 'running' ? 'bg-blue-900/30 border border-blue-700' :
                    'bg-green-900/20 border border-green-700'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
                    step.status === 'completed' ? 'bg-green-600' :
                    'bg-blue-600 animate-pulse'
                  }`}>
                    {step.status === 'completed' ? '✓' : getStepIcon(step.agent)}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">{getStepName(step.agent)}</div>
                    <div className="text-xs text-gray-500">{step.action}</div>
                  </div>
                  {step.duration && (
                    <div className="text-xs text-gray-500">
                      {(step.duration / 1000).toFixed(1)}s
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 空状态 */}
        {executedSteps.length === 0 && phase === 'idle' && (
          <div className="text-center text-gray-500 py-8">
            <div className="text-4xl mb-4">📝</div>
            <p className="text-sm">等待开始创作...</p>
            <p className="text-xs mt-2">在对话框输入主题开始</p>
          </div>
        )}

        {/* 完成状态 */}
        {phase === 'complete' && (
          <div className="bg-green-900/20 border border-green-700 rounded-lg p-4 text-center">
            <div className="text-2xl mb-2">✅</div>
            <div className="text-sm font-medium text-green-400">创作完成</div>
          </div>
        )}
      </div>
    </div>
  );
}

function getPhaseIcon(phase: string): string {
  const icons: Record<string, string> = {
    idle: '⏳',
    planning: '📋',
    writing: '✍️',
    reviewing: '🔍',
    complete: '✅',
  };
  return icons[phase] || '⏳';
}

function getPhaseName(phase: string): string {
  const names: Record<string, string> = {
    idle: '等待开始',
    planning: '规划中',
    writing: '写作中',
    reviewing: '审查中',
    complete: '已完成',
  };
  return names[phase] || '等待开始';
}

function getStepIcon(agent: string): string {
  const icons: Record<string, string> = {
    planner: '📋',
    writer: '✍️',
    reviewer: '🔍',
  };
  return icons[agent] || '⚙️';
}

function getStepName(agent: string): string {
  const names: Record<string, string> = {
    planner: '规划师',
    writer: '作家',
    reviewer: '审查员',
  };
  return names[agent] || agent;
}
